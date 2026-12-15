import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { applySchema, openPool } from '../src/db/pool.js';
import { createTestDatabase, dropTestDatabase } from '../test/isolate.js';

const adminUrl =
  process.env.DATABASE_URL ?? 'postgres://hold:hold@127.0.0.1:55432/hold';
const rows = 3000;
const rounds = 3;
const perRound = 40;
const pageLimit = 50;
const listSql = `SELECT p.id, p.resident_id, p.shelf_id, p.carrier_code, p.status,
       p.received_at, r.name AS resident_name, s.code AS shelf_code,
       COALESCE(
         json_agg(
           json_build_object('type', e.type, 'at', e.at)
           ORDER BY e.id
         ) FILTER (WHERE e.id IS NOT NULL),
         '[]'::json
       ) AS events
  FROM parcels p
  JOIN residents r ON r.id = p.resident_id
  JOIN shelves s ON s.id = p.shelf_id
  LEFT JOIN events e ON e.parcel_id = p.id
  GROUP BY p.id, r.name, s.code
  ORDER BY p.received_at, p.id`;

function reservePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

function percentile(sorted, p) {
  const index = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1,
  );
  return sorted[Math.max(0, index)];
}

function summarize(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  return {
    n: sorted.length,
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
    min: sorted[0],
    max: sorted[sorted.length - 1],
  };
}

async function seed(pool) {
  await pool.query(
    `INSERT INTO residents (id, name, room) VALUES ('r1', 'Олена Коваль', '214')`,
  );
  await pool.query(
    `INSERT INTO shelves (id, code, capacity, used) VALUES ('s1', 'A-1', $1, $1)`,
    [rows],
  );
  await pool.query(
    `INSERT INTO parcels (id, resident_id, shelf_id, carrier_code, status, received_at)
     SELECT 'p' || g, 'r1', 's1', 'NP-' || g, 'received', now()
     FROM generate_series(1, $1) g`,
    [rows],
  );
  await pool.query(
    `INSERT INTO events (parcel_id, type, at)
     SELECT 'p' || g, 'arrived', now() FROM generate_series(1, $1) g`,
    [rows],
  );
}

function startServer(connectionString, port) {
  const child = spawn(process.execPath, ['scripts/serve.js'], {
    env: {
      ...process.env,
      DATABASE_URL: connectionString,
      PORT: String(port),
      GIT_SHA: 'load',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const ready = new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(
      () => reject(new Error(output || 'server did not listen')),
      8000,
    );
    const onData = (chunk) => {
      output += chunk.toString();
      if (output.includes('"message":"listen"')) {
        clearTimeout(timer);
        resolve();
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
  });
  return { child, ready };
}

async function timeGet(port, path) {
  const started = performance.now();
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    headers: { 'x-actor': 'desk', 'x-request-id': 'load' },
  });
  await response.arrayBuffer();
  if (response.status !== 200) {
    throw new Error(`${path} -> ${response.status}`);
  }
  return performance.now() - started;
}

function readServerCpu(pid) {
  return new Promise((resolve) => {
    const ps = spawn('ps', ['-o', 'time=', '-p', String(pid)]);
    let out = '';
    ps.stdout.on('data', (chunk) => {
      out += chunk.toString();
    });
    ps.on('close', () => resolve(out.trim()));
  });
}

function parseTimeToMs(time) {
  const parts = time.trim().split(/[-:]/).map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 2) return (parts[0] * 60 + parts[1]) * 1000;
  if (parts.length === 3)
    return (parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000;
  if (parts.length === 4)
    return (
      (parts[0] * 86400 + parts[1] * 3600 + parts[2] * 60 + parts[3]) * 1000
    );
  return 0;
}

async function measure(port, path, serverPid) {
  for (let i = 0; i < 3; i += 1) await timeGet(port, path);
  const roundsOut = [];
  for (let round = 0; round < rounds; round += 1) {
    const samples = [];
    const cpuBefore = await readServerCpu(serverPid);
    const wallBefore = performance.now();
    for (let i = 0; i < perRound; i += 1)
      samples.push(await timeGet(port, path));
    const wall = performance.now() - wallBefore;
    const cpuAfter = await readServerCpu(serverPid);
    const cpuMs = Math.max(
      0,
      parseTimeToMs(cpuAfter) - parseTimeToMs(cpuBefore),
    );
    roundsOut.push({
      ...summarize(samples),
      wallMs: Math.round(wall),
      cpuMs: Math.round(cpuMs),
      waitMs: Math.round(Math.max(0, wall - cpuMs)),
    });
  }
  return roundsOut;
}

async function measureConcurrent(port, serverPid) {
  const samples = [];
  const cpuBefore = await readServerCpu(serverPid);
  const wallBefore = performance.now();
  for (let i = 0; i < perRound; i += 1) {
    const started = performance.now();
    await Promise.all([
      timeGet(port, `/parcels?limit=${pageLimit}`),
      timeGet(port, '/parcels/p1'),
    ]);
    samples.push(performance.now() - started);
  }
  const wall = performance.now() - wallBefore;
  const cpuAfter = await readServerCpu(serverPid);
  const cpuMs = Math.max(0, parseTimeToMs(cpuAfter) - parseTimeToMs(cpuBefore));
  return {
    ...summarize(samples),
    wallMs: Math.round(wall),
    cpuMs: Math.round(cpuMs),
    waitMs: Math.round(Math.max(0, wall - cpuMs)),
  };
}

async function measureMixed(port) {
  const samples = [];
  for (let i = 0; i < 20; i += 1) {
    const started = performance.now();
    const id = `mix-${i}`;
    await Promise.all([
      timeGet(port, `/parcels?limit=${pageLimit}`),
      fetch(`http://127.0.0.1:${port}/parcels`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-actor': 'desk',
          'x-request-id': `load-mix-${i}`,
        },
        body: JSON.stringify({
          id,
          residentId: 'r1',
          shelfId: 's1',
          carrierCode: `NP-${id}`,
          at: '2026-10-01T10:00:00.000Z',
        }),
      }).then(async (response) => {
        await response.arrayBuffer();
        if (response.status !== 201 && response.status !== 409) {
          throw new Error(`receive -> ${response.status}`);
        }
      }),
    ]);
    samples.push(performance.now() - started);
  }
  return summarize(samples);
}

function explainText(result) {
  return result.rows.map((row) => row['QUERY PLAN']).join('\n');
}

function line(label, roundsOut) {
  return roundsOut
    .map(
      (round, index) =>
        `${label} раунд ${index + 1}: n=${round.n} p50=${round.p50.toFixed(1)}мс p95=${round.p95.toFixed(1)}мс p99=${round.p99.toFixed(1)}мс min=${round.min.toFixed(1)} max=${round.max.toFixed(1)} wall=${round.wallMs}мс cpu=${round.cpuMs}мс wait=${round.waitMs}мс`,
    )
    .join('\n');
}

const isolated = await createTestDatabase(adminUrl);
const pool = await openPool(isolated.connectionString);
try {
  await applySchema(pool);
  await seed(pool);
  // room for mixed receive while shelf is full at capacity=rows
  await pool.query(
    `UPDATE shelves SET capacity = capacity + 50 WHERE id = 's1'`,
  );
  const counts = await pool.query(
    `SELECT
       (SELECT count(*) FROM parcels) AS parcels,
       (SELECT count(*) FROM events) AS events`,
  );
  const before = await pool.query(
    `EXPLAIN (ANALYZE, BUFFERS) ${listSql} LIMIT ${rows}`,
  );
  const limitedExplain = await pool.query(
    `EXPLAIN (ANALYZE, BUFFERS) ${listSql} LIMIT ${pageLimit}`,
  );
  const port = await reservePort();
  const server = startServer(isolated.connectionString, port);
  await server.ready;
  const listFull = await measure(
    port,
    `/parcels?limit=${rows}`,
    server.child.pid,
  );
  const listPage = await measure(
    port,
    `/parcels?limit=${pageLimit}`,
    server.child.pid,
  );
  const one = await measure(port, '/parcels/p1', server.child.pid);
  const concurrent = await measureConcurrent(port, server.child.pid);
  const mixed = await measureMixed(port);
  const rss = await new Promise((resolve) => {
    const ps = spawn('ps', ['-o', 'rss=', '-p', String(server.child.pid)]);
    let out = '';
    ps.stdout.on('data', (chunk) => {
      out += chunk.toString();
    });
    ps.on('close', () => resolve(Number(out.trim())));
  });
  server.child.kill('SIGTERM');
  await new Promise((resolve) => server.child.once('exit', resolve));

  const fullP50 = listFull.map((r) => r.p50.toFixed(1)).join('/');
  const pageP50 = listPage.map((r) => r.p50.toFixed(1)).join('/');

  const report = `# Навантаження Hold

Рядків: parcels=${counts.rows[0].parcels}, events=${counts.rows[0].events}.
Пам'ять процесу списку: rss=${rss} КБ.
Команда: \`make load\`.
cpu= у рядках нижче - час CPU процесу \`scripts/serve.js\` (\`ps time\`), не клієнта.
p50 повний список (limit=${rows}): ${fullP50} мс.
p50 зі лімітом (limit=${pageLimit}): ${pageP50} мс.

## Повний список (limit=${rows})

${line('повний', listFull)}

## Список зі лімітом (limit=${pageLimit})

${line('ліміт', listPage)}

## Одна посилка

${line('одна', one)}

## Concurrent: GET список + GET одна

concurrent: n=${concurrent.n} p50=${concurrent.p50.toFixed(1)}мс p95=${concurrent.p95.toFixed(1)}мс p99=${concurrent.p99.toFixed(1)}мс wall=${concurrent.wallMs}мс cpu=${concurrent.cpuMs}мс wait=${concurrent.waitMs}мс

## Concurrent: GET список + POST receive

mixed: n=${mixed.n} p50=${mixed.p50.toFixed(1)}мс p95=${mixed.p95.toFixed(1)}мс p99=${mixed.p99.toFixed(1)}мс

## EXPLAIN ANALYZE повний список

\`\`\`text
${explainText(before)}
\`\`\`

## EXPLAIN ANALYZE limit=${pageLimit}

\`\`\`text
${explainText(limitedExplain)}
\`\`\`
`;
  mkdirSync('reports', { recursive: true });
  writeFileSync('reports/load.md', report);
  process.stdout.write(report);
} finally {
  await pool.end();
  await dropTestDatabase(adminUrl, isolated.name);
}

import { spawn } from 'node:child_process';
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { applySchema, openPool } from '../src/db/pool.js';
import { createTestDatabase, dropTestDatabase } from '../test/isolate.js';

const adminUrl =
  process.env.DATABASE_URL ?? 'postgres://hold:hold@127.0.0.1:55432/hold';
const rows = 3000;
const pageLimit = 50;
const samples = 80;
const outDir = 'reports/cpu';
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

function startProfiledServer(connectionString, port) {
  mkdirSync(outDir, { recursive: true });
  for (const name of readdirSync(outDir)) {
    if (name.endsWith('.cpuprofile')) {
      try {
        renameSync(join(outDir, name), join(outDir, `${name}.bak`));
      } catch {
        // ignore stale rename races
      }
    }
  }
  const child = spawn(
    process.execPath,
    [
      '--cpu-prof',
      `--cpu-prof-dir=${outDir}`,
      '--cpu-prof-name=serve-load.cpuprofile',
      '--cpu-prof-interval=100',
      'scripts/serve-for-profile.js',
    ],
    {
      env: {
        ...process.env,
        DATABASE_URL: connectionString,
        PORT: String(port),
        GIT_SHA: 'cpu-prof',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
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
    headers: { 'x-actor': 'desk', 'x-request-id': 'cpu-prof' },
  });
  await response.arrayBuffer();
  if (response.status !== 200) {
    throw new Error(`${path} -> ${response.status}`);
  }
  return performance.now() - started;
}

function readCpu(pid) {
  return new Promise((resolve) => {
    const ps = spawn('ps', ['-o', 'pid=,time=', '-p', String(pid)]);
    let out = '';
    ps.stdout.on('data', (chunk) => {
      out += chunk.toString();
    });
    ps.on('close', () => resolve(out.trim()));
  });
}

function parseTimeToMs(time) {
  // Darwin: [[dd-]hh:]mm:ss.xx ; Linux: [[dd-]hh:]mm:ss
  const cleaned = time.trim().replace(/,/g, '');
  const parts = cleaned.split(/[-:]/).map(Number);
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

function profileHot(file) {
  const profile = JSON.parse(readFileSync(file, 'utf8'));
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const hits = new Map();
  for (const id of profile.samples) {
    hits.set(id, (hits.get(id) ?? 0) + 1);
  }
  const ranked = [...hits.entries()]
    .map(([id, count]) => {
      const node = nodes.get(id);
      const fn = node?.callFrame?.functionName || '(anonymous)';
      const url = node?.callFrame?.url || '';
      return { fn, url, count };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
  const total = profile.samples.length;
  const intervalMs = profile.timeDeltas
    ? profile.timeDeltas.reduce((a, b) => a + b, 0) / 1000
    : 0;
  return {
    totalSamples: total,
    approxMs: Math.round(intervalMs),
    ranked,
  };
}

function explainMs(result) {
  const text = result.rows.map((row) => row['QUERY PLAN']).join('\n');
  return {
    text,
    ms: Number(text.match(/Execution Time: ([\d.]+) ms/)?.[1] ?? 0),
  };
}

const isolated = await createTestDatabase(adminUrl);
const pool = await openPool(isolated.connectionString);
try {
  await applySchema(pool);
  await seed(pool);
  const fullExplain = explainMs(
    await pool.query(`EXPLAIN (ANALYZE, BUFFERS) ${listSql} LIMIT ${rows}`),
  );
  const pageExplain = explainMs(
    await pool.query(
      `EXPLAIN (ANALYZE, BUFFERS) ${listSql} LIMIT ${pageLimit}`,
    ),
  );

  const port = await reservePort();
  const server = startProfiledServer(isolated.connectionString, port);
  await server.ready;

  for (let i = 0; i < 8; i += 1)
    await timeGet(port, `/parcels?limit=${pageLimit}`);

  const cpuBefore = await readCpu(server.child.pid);
  const wallBefore = performance.now();
  const latencies = [];
  for (let i = 0; i < samples; i += 1) {
    latencies.push(await timeGet(port, `/parcels?limit=${pageLimit}`));
  }
  const wallMs = performance.now() - wallBefore;
  const cpuAfter = await readCpu(server.child.pid);
  const serverCpuMs = Math.max(
    0,
    parseTimeToMs(cpuAfter.split(/\s+/).pop()) -
      parseTimeToMs(cpuBefore.split(/\s+/).pop()),
  );

  server.child.kill('SIGINT');
  const exit = await Promise.race([
    new Promise((resolve) =>
      server.child.once('exit', (code, signal) => resolve({ code, signal })),
    ),
    new Promise((resolve) =>
      setTimeout(() => resolve({ timeout: true }), 5000),
    ),
  ]);
  if (exit.timeout) {
    server.child.kill('SIGKILL');
    await new Promise((resolve) => server.child.once('exit', resolve));
  }

  const profilePath = join(outDir, 'serve-load.cpuprofile');
  let hot = { totalSamples: 0, approxMs: 0, ranked: [] };
  try {
    hot = profileHot(profilePath);
  } catch {
    const found = readdirSync(outDir).find(
      (name) => name.endsWith('.cpuprofile') && !name.endsWith('.bak'),
    );
    if (found) {
      const from = join(outDir, found);
      if (from !== profilePath) renameSync(from, profilePath);
      hot = profileHot(profilePath);
    }
  }

  const sorted = [...latencies].sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length * 0.5)];
  const avg = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const serverCpuPerReq = serverCpuMs / samples;
  const pgPerReq = pageExplain.ms;
  // Wall клієнта ≈ CPU Node + час у Postgres/сокеті. Postgres беремо з EXPLAIN;
  // залишок після CPU і Postgres - мережа localhost і JSON поза SQL.
  const otherWait = Math.max(0, avg - serverCpuPerReq - pgPerReq);

  const report = `# Профіль сервера Hold

Команда: \`node --cpu-prof scripts/serve-for-profile.js\` (\`make server-profile\`).
Обгортка ловить SIGINT і робить \`process.exit(0)\`, інакше V8 не пише профіль.
Навантаження: ${samples} × GET /parcels?limit=${pageLimit} на ${rows} посилках.

## Поділ часу одного запиту (середнє, limit=${pageLimit})

| Частина | мс | Як виміряно |
| --- | ---: | --- |
| Відповідь клієнту (avg) | ${avg.toFixed(1)} | fetch wall |
| CPU процесу serve | ${serverCpuPerReq.toFixed(1)} | \`ps time\` pid serve до/після вікна / ${samples} |
| Postgres (EXPLAIN) | ${pgPerReq.toFixed(1)} | Execution Time LIMIT ${pageLimit} |
| Інше очікування (оцінка) | ${otherWait.toFixed(1)} | avg − CPU serve − Postgres |

p50 клієнта: ${p50.toFixed(1)} мс. Wall вікна: ${Math.round(wallMs)} мс. CPU serve за вікно: ${Math.round(serverCpuMs)} мс (\`${cpuBefore}\` → \`${cpuAfter}\`).

Повний список EXPLAIN Execution Time: ${fullExplain.ms.toFixed(1)} мс (LIMIT ${rows}).

Висновок: CPU Node на запит ≈ ${serverCpuPerReq.toFixed(1)} мс (${((100 * serverCpuPerReq) / avg).toFixed(0)}% avg). Postgres на сторінку ≈ ${pgPerReq.toFixed(1)} мс. Решта wall - очікування сокета/пулу і серіалізація поза виміряним SQL.

## CPU profile (топ зразків)

Файл: \`${profilePath}\`. Зразків: ${hot.totalSamples}, тривалість профілю ≈ ${hot.approxMs} мс.

${hot.ranked
  .map(
    (row, i) =>
      `${i + 1}. ${row.count}× \`${row.fn || '(anonymous)'}\` ${row.url.replace(process.cwd(), '.')}`,
  )
  .join('\n')}

## EXPLAIN ANALYZE limit=${pageLimit}

\`\`\`text
${pageExplain.text}
\`\`\`
`;

  mkdirSync('reports', { recursive: true });
  writeFileSync('reports/server-profile.md', report);
  process.stdout.write(report);
} finally {
  await pool.end();
  await dropTestDatabase(adminUrl, isolated.name);
}

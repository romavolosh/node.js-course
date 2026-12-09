import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import test from 'node:test';
import { openPool } from '../src/db/pool.js';
import { createTestDatabase, dropTestDatabase } from './isolate.js';

const adminUrl =
  process.env.DATABASE_URL ?? 'postgres://hold:hold@127.0.0.1:55432/hold';

function reservePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

function startServer(connectionString, port) {
  const child = spawn(process.execPath, ['scripts/serve.js'], {
    env: {
      ...process.env,
      DATABASE_URL: connectionString,
      PORT: String(port),
      GIT_SHA: 'release-sha',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const ready = new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => {
      reject(new Error(output || 'server did not listen'));
    }, 8000);
    const onData = (chunk) => {
      output += chunk.toString();
      if (output.includes('"message":"listen"')) {
        clearTimeout(timer);
        resolve();
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`server exited ${code}: ${output}`));
    });
  });
  return { child, ready };
}

function applyFile(connectionString, file, each) {
  const args = ['scripts/apply-sql.js', file];
  if (each) args.push('--each');
  const child = spawn(process.execPath, args, {
    env: { ...process.env, DATABASE_URL: connectionString },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return new Promise((resolve, reject) => {
    let output = '';
    child.stdout.on('data', (chunk) => {
      output += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      output += chunk.toString();
    });
    child.once('exit', (code) => {
      if (code === 0) resolve(output);
      else reject(new Error(output || `apply-sql exited ${code}`));
    });
  });
}

async function stopServer(child) {
  if (child.exitCode !== null) return;
  child.kill('SIGTERM');
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve();
    }, 2000);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

test('startup migrates structure only and /version returns the sha', async () => {
  const isolated = await createTestDatabase(adminUrl);
  const port = await reservePort();
  const server = startServer(isolated.connectionString, port);
  try {
    await server.ready;
    const version = await fetch(`http://127.0.0.1:${port}/version`);
    assert.equal(version.status, 200);
    assert.deepEqual(await version.json(), { sha: 'release-sha' });

    const pool = await openPool(isolated.connectionString);
    const indexes = await pool.query(
      `SELECT indexname FROM pg_indexes
       WHERE indexname IN ('events_parcel_id_idx', 'parcels_status_idx')`,
    );
    const demo = await pool.query(`SELECT id FROM residents WHERE id = 'demo'`);
    const data = await pool.query(
      `SELECT id FROM schema_migrations WHERE id = 'normalize-carrier'`,
    );
    await pool.end();
    assert.equal(indexes.rowCount, 0);
    assert.equal(demo.rowCount, 0);
    assert.equal(data.rowCount, 0);

    await applyFile(isolated.connectionString, 'src/db/002_indexes.sql', true);
    await applyFile(isolated.connectionString, 'src/db/003_data.sql', false);
    await applyFile(isolated.connectionString, 'src/db/seed.sql', false);

    const after = await openPool(isolated.connectionString);
    const built = await after.query(
      `SELECT indexname FROM pg_indexes
       WHERE indexname IN ('events_parcel_id_idx', 'parcels_status_idx')`,
    );
    const seeded = await after.query(
      `SELECT id FROM residents WHERE id = 'demo'`,
    );
    const marked = await after.query(
      `SELECT id FROM schema_migrations WHERE id = 'normalize-carrier'`,
    );
    await after.end();
    assert.equal(built.rowCount, 2);
    assert.equal(seeded.rowCount, 1);
    assert.equal(marked.rowCount, 1);
  } finally {
    await stopServer(server.child);
    await dropTestDatabase(adminUrl, isolated.name);
  }
});

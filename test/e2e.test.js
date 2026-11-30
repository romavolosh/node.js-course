import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import test from 'node:test';
import { applySchema, openPool } from '../src/db/pool.js';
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
    env: { ...process.env, DATABASE_URL: connectionString, PORT: String(port) },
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
        resolve(output);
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

async function call(port, path, options = {}) {
  const headers = {
    'x-request-id': 'bp-e2e',
    'x-actor': 'desk',
  };
  let body;
  if (options.body !== undefined) {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(options.body);
  }
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body,
  });
  return { status: response.status, body: await response.json() };
}

test('the serve process intakes and claims a parcel', async () => {
  const isolated = await createTestDatabase(adminUrl);
  const pool = await openPool(isolated.connectionString);
  await applySchema(pool);
  await pool.end();
  const port = await reservePort();
  const server = startServer(isolated.connectionString, port);
  try {
    await server.ready;
    assert.equal(
      (
        await call(port, '/residents', {
          method: 'POST',
          body: { id: 'r1', name: 'Олена Коваль', room: '214' },
        })
      ).status,
      201,
    );
    assert.equal(
      (
        await call(port, '/shelves', {
          method: 'POST',
          body: { id: 's1', code: 'A-1', capacity: 1 },
        })
      ).status,
      201,
    );
    const received = await call(port, '/parcels', {
      method: 'POST',
      body: {
        id: 'p1',
        residentId: 'r1',
        shelfId: 's1',
        carrierCode: 'NP-p1',
        at: '2026-10-01T10:00:00.000Z',
      },
    });
    assert.equal(received.status, 201);
    assert.equal(received.body.status, 'received');
    const claimed = await call(port, '/parcels/p1/claim', {
      method: 'POST',
      body: { at: '2026-10-01T12:00:00.000Z' },
    });
    assert.equal(claimed.status, 200);
    assert.equal(claimed.body.status, 'claimed');
    assert.equal((await call(port, '/shelves/s1')).body.used, 0);
  } finally {
    await stopServer(server.child);
    await dropTestDatabase(adminUrl, isolated.name);
  }
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createPool } from '../src/db/pool.js';
import { createApp } from '../src/index.js';
import { createPostgresStore } from '../src/stores/postgres.js';
import { createTestDatabase, dropTestDatabase } from './isolate.js';

const adminUrl =
  process.env.DATABASE_URL ?? 'postgres://hold:hold@127.0.0.1:55432/hold';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function call(port, path, options = {}) {
  const headers = { 'x-request-id': options.requestId ?? 'bp-db' };
  if (options.actor !== false) headers['x-actor'] = options.actor ?? 'desk';
  if (options.idempotencyKey)
    headers['idempotency-key'] = options.idempotencyKey;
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

test('pool.js does not run SQL; ping and schema live on the store', () => {
  const poolSource = readFileSync(join(root, 'src/db/pool.js'), 'utf8');
  assert.equal(/\bSELECT\b/i.test(poolSource), false);
  assert.equal(/schema\.sql/i.test(poolSource), false);
  assert.equal(/\bquery\s*\(/.test(poolSource), false);
  const storeSource = readFileSync(
    join(root, 'src/stores/postgres.js'),
    'utf8',
  );
  assert.match(storeSource, /SELECT now\(\)/);
  assert.match(storeSource, /schema\.sql/);
  assert.match(storeSource, /async ping\(/);
  assert.match(storeSource, /async applySchema\(/);
});

test('startup refuses to listen when the database does not answer', async () => {
  const pool = createPool('postgres://hold:hold@127.0.0.1:1/hold');
  const store = createPostgresStore(pool);
  await assert.rejects(store.ping(), /connect|timeout|ECONNREFUSED/i);
  await pool.end().catch(() => {});
});

test('the same scenarios run in a fresh postgres database', async () => {
  const isolated = await createTestDatabase(adminUrl);
  const pool = createPool(isolated.connectionString);
  const store = createPostgresStore(pool);
  await store.ping();
  await store.applySchema();
  const lines = [];
  const app = createApp({
    store,
    writeLog(line) {
      lines.push(JSON.parse(line));
    },
  });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const port = app.server.address().port;
  try {
    const denied = await call(port, '/residents', {
      method: 'POST',
      actor: false,
      body: { id: 'r1', name: 'Олена Коваль', room: '214' },
    });
    assert.equal(denied.status, 401);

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
      requestId: 'bp-receive',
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
    assert.deepEqual(
      received.body.events.map((event) => event.type),
      ['arrived'],
    );
    assert.equal((await call(port, '/shelves/s1')).body.used, 1);

    const full = await call(port, '/parcels', {
      method: 'POST',
      body: {
        id: 'p2',
        residentId: 'r1',
        shelfId: 's1',
        carrierCode: 'NP-p2',
        at: '2026-10-03T10:00:00.000Z',
      },
    });
    assert.equal(full.status, 409);
    assert.equal(full.body.code, 'shelf_full');

    const notified = await call(port, '/parcels/p1/notify', {
      method: 'POST',
      body: { at: '2026-10-01T11:00:00.000Z' },
    });
    assert.equal(notified.body.status, 'notified');
    const claimed = await call(port, '/parcels/p1/claim', {
      method: 'POST',
      idempotencyKey: 'claim-p1',
      body: { at: '2026-10-01T12:00:00.000Z' },
    });
    const replayed = await call(port, '/parcels/p1/claim', {
      method: 'POST',
      idempotencyKey: 'claim-p1',
      body: { at: '2026-10-02T12:00:00.000Z' },
    });
    assert.equal(claimed.body.status, 'claimed');
    assert.deepEqual(replayed.body, claimed.body);
    assert.equal((await call(port, '/shelves/s1')).body.used, 0);

    await call(port, '/shelves', {
      method: 'POST',
      body: { id: 's-race', code: 'R-1', capacity: 1 },
    });
    await call(port, '/parcels', {
      method: 'POST',
      body: {
        id: 'p-race',
        residentId: 'r1',
        shelfId: 's-race',
        carrierCode: 'NP-race',
        at: '2026-10-01T10:00:00.000Z',
      },
    });
    const [raceA, raceB] = await Promise.all([
      call(port, '/parcels/p-race/claim', {
        method: 'POST',
        idempotencyKey: 'claim-race',
        body: { at: '2026-10-01T12:00:00.000Z' },
      }),
      call(port, '/parcels/p-race/claim', {
        method: 'POST',
        idempotencyKey: 'claim-race',
        body: { at: '2026-10-01T12:05:00.000Z' },
      }),
    ]);
    assert.equal(raceA.status, 200);
    assert.equal(raceB.status, 200);
    assert.deepEqual(raceB.body, raceA.body);
    assert.equal(raceA.body.code, undefined);
    assert.equal(raceA.body.events.length, 2);
    assert.equal((await call(port, '/shelves/s-race')).body.used, 0);

    const again = await call(port, '/parcels/p1/notify', {
      method: 'POST',
      body: { at: '2026-10-01T13:00:00.000Z' },
    });
    assert.equal(again.status, 409);
    assert.equal((await call(port, '/parcels/p1')).body.events.length, 3);

    const second = await call(port, '/parcels', {
      method: 'POST',
      body: {
        id: 'p2',
        residentId: 'r1',
        shelfId: 's1',
        carrierCode: 'NP-p2',
        at: '2026-10-03T10:00:00.000Z',
      },
    });
    assert.equal(second.status, 201);
    const expired = await call(port, '/parcels/p2/expire', {
      method: 'POST',
      body: { at: '2026-10-08T10:00:00.000Z' },
    });
    assert.equal(expired.body.status, 'expired');
    assert.deepEqual(
      expired.body.events.map((event) => event.type),
      ['arrived', 'expired'],
    );
    assert.equal((await call(port, '/shelves/s1')).body.used, 0);

    store.resetQueries();
    const list = await call(port, '/parcels', { requestId: 'bp-list' });
    assert.equal(list.body.length, 3);
    assert.ok(list.body.every((row) => row.residentName === 'Олена Коваль'));
    assert.ok(list.body.some((row) => row.shelfCode === 'A-1'));
    assert.ok(list.body.some((row) => row.shelfCode === 'R-1'));
    assert.equal(store.queries(), 1);
    const listQueries = lines.filter(
      (line) =>
        line.businessProcessId === 'bp-list' && line.message === 'db.query',
    );
    const listStarts = listQueries.filter((line) => line.result === 'start');
    assert.equal(
      listStarts.length,
      1,
      'list must issue one db.query, not one per parcel',
    );
    assert.match(listStarts[0].op, /SELECT p\.id/i);
    assert.ok(listQueries.some((line) => line.result === 'ok'));

    await call(port, '/shelves', {
      method: 'POST',
      body: { id: 's2', code: 'B-1', capacity: 1 },
    });
    store.failNext();
    const failed = await call(port, '/parcels', {
      method: 'POST',
      body: {
        id: 'p3',
        residentId: 'r1',
        shelfId: 's2',
        carrierCode: 'NP-p3',
        at: '2026-10-04T10:00:00.000Z',
      },
    });
    assert.equal(failed.status, 503);
    assert.equal((await call(port, '/shelves/s2')).body.used, 0);
    assert.equal((await call(port, '/parcels')).body.length, 3);

    const missing = await call(port, '/parcels', {
      method: 'POST',
      body: {
        id: 'p4',
        residentId: 'nobody',
        shelfId: 's2',
        carrierCode: 'NP-p4',
        at: '2026-10-04T10:00:00.000Z',
      },
    });
    assert.equal(missing.status, 404);

    await call(port, '/shelves', {
      method: 'POST',
      body: { id: 's3', code: 'C-1', capacity: 1 },
    });
    const beforeBreak = (await call(port, '/parcels')).body.length;
    const eventsBefore = await pool.query(
      'SELECT count(*)::int AS n FROM events',
    );
    // receive без ключа: resident, shelf FOR UPDATE, shelf used+1, потім INSERT.
    // Після 3-го query обриваємо бекенд - слот уже змінений у tx, події ще немає.
    store.killBackendAfterQueries(3);
    const broken = await call(port, '/parcels', {
      method: 'POST',
      body: {
        id: 'p-break',
        residentId: 'r1',
        shelfId: 's3',
        carrierCode: 'NP-break',
        at: '2026-10-05T10:00:00.000Z',
      },
    });
    assert.equal(broken.status, 503);
    assert.equal(broken.body.code, 'store_unavailable');

    const checkPool = createPool(isolated.connectionString);
    const checkStore = createPostgresStore(checkPool);
    try {
      assert.equal((await checkStore.getShelf('s3')).used, 0);
      const parcels = await checkStore.listParcels();
      assert.equal(parcels.length, beforeBreak);
      assert.equal(
        parcels.some((parcel) => parcel.id === 'p-break'),
        false,
      );
      const eventsAfter = await checkPool.query(
        'SELECT count(*)::int AS n FROM events',
      );
      assert.equal(eventsAfter.rows[0].n, eventsBefore.rows[0].n);
    } finally {
      await checkPool.end();
    }

    const trace = lines.filter(
      (line) => line.businessProcessId === 'bp-receive',
    );
    assert.ok(trace.some((line) => line.message === 'db.query'));
    assert.ok(trace.every((line) => line.businessProcessId === 'bp-receive'));
  } finally {
    await new Promise((resolve) => app.server.close(resolve));
    await pool.end().catch(() => {});
    await dropTestDatabase(adminUrl, isolated.name);
  }
});

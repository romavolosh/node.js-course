import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/index.js';

async function withDesk(fn) {
  const lines = [];
  const app = createApp({
    writeLog(line) {
      lines.push(JSON.parse(line));
    },
  });
  await new Promise((resolve) => {
    app.server.listen(0, '127.0.0.1', resolve);
  });
  const port = app.server.address().port;
  try {
    await fn({ port, lines, store: app.store });
  } finally {
    await new Promise((resolve) => app.server.close(resolve));
  }
}

async function call(port, path, options = {}) {
  const method = options.method ?? 'GET';
  const headers = { 'x-request-id': options.requestId ?? 'bp-1' };
  if (options.actor !== false) headers['x-actor'] = options.actor ?? 'desk';
  if (options.idempotencyKey)
    headers['idempotency-key'] = options.idempotencyKey;
  let body;
  if (options.body !== undefined) {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(options.body);
  }
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    method,
    headers,
    body,
  });
  return {
    status: response.status,
    body: await response.json(),
    process: response.headers.get('x-business-process-id'),
  };
}

async function seed(port, shelf = { id: 's1', code: 'A-1', capacity: 1 }) {
  const resident = await call(port, '/residents', {
    method: 'POST',
    body: { id: 'r1', name: 'Олена Коваль', room: '214' },
  });
  assert.equal(resident.status, 201);
  const created = await call(port, '/shelves', { method: 'POST', body: shelf });
  assert.equal(created.status, 201);
}

function parcelBody(id, shelfId = 's1') {
  return {
    id,
    residentId: 'r1',
    shelfId,
    carrierCode: `NP-${id}`,
    at: '2026-10-01T10:00:00.000Z',
  };
}

test('actor is required before any write', async () => {
  await withDesk(async ({ port }) => {
    const denied = await call(port, '/residents', {
      method: 'POST',
      actor: false,
      body: { id: 'r1', name: 'Олена Коваль', room: '214' },
    });
    assert.equal(denied.status, 401);
    assert.equal(denied.body.code, 'no_actor');

    const shelfDenied = await call(port, '/shelves', {
      method: 'POST',
      actor: false,
      body: { id: 's1', code: 'A-1', capacity: 1 },
    });
    assert.equal(shelfDenied.status, 401);
    assert.equal(shelfDenied.body.code, 'no_actor');

    await seed(port);
    await call(port, '/parcels', { method: 'POST', body: parcelBody('p1') });

    for (const path of [
      '/parcels',
      '/parcels/p1/notify',
      '/parcels/p1/claim',
      '/parcels/p1/expire',
    ]) {
      const body =
        path === '/parcels'
          ? parcelBody('p-denied')
          : { at: '2026-10-01T12:00:00.000Z' };
      const result = await call(port, path, {
        method: 'POST',
        actor: false,
        body,
      });
      assert.equal(result.status, 401, path);
      assert.equal(result.body.code, 'no_actor', path);
    }

    const list = await call(port, '/parcels');
    assert.equal(list.body.length, 1);
  });
});

test('write bodies reject missing fields and non-objects', async () => {
  await withDesk(async ({ port }) => {
    const missingResident = await call(port, '/residents', {
      method: 'POST',
      body: { id: 'r1', name: 'Олена' },
    });
    assert.equal(missingResident.status, 400);
    assert.equal(missingResident.body.code, 'bad_resident');

    const arrayBody = await call(port, '/shelves', {
      method: 'POST',
      body: [{ id: 's1', code: 'A-1', capacity: 1 }],
    });
    assert.equal(arrayBody.status, 400);
    assert.equal(arrayBody.body.code, 'bad_shelf');

    await seed(port);
    const missingParcel = await call(port, '/parcels', {
      method: 'POST',
      body: { id: 'p1', residentId: 'r1', shelfId: 's1' },
    });
    assert.equal(missingParcel.status, 400);
    assert.equal(missingParcel.body.code, 'bad_parcel');
  });
});

test('intake, notify and claim keep the shelf and the ledger', async () => {
  await withDesk(async ({ port, lines }) => {
    await seed(port);
    const received = await call(port, '/parcels', {
      method: 'POST',
      requestId: 'bp-receive',
      body: parcelBody('p1'),
    });
    assert.equal(received.status, 201);
    assert.equal(received.body.status, 'received');
    assert.equal(received.body.residentName, 'Олена Коваль');
    assert.equal(received.body.shelfCode, 'A-1');
    assert.deepEqual(
      received.body.events.map((event) => event.type),
      ['arrived'],
    );
    assert.equal(received.process, 'bp-receive');
    const occupied = await call(port, '/shelves/s1');
    assert.equal(occupied.body.used, 1);

    const notified = await call(port, '/parcels/p1/notify', {
      method: 'POST',
      body: { at: '2026-10-01T11:00:00.000Z' },
    });
    assert.equal(notified.status, 200);
    assert.equal(notified.body.status, 'notified');
    assert.equal((await call(port, '/shelves/s1')).body.used, 1);

    const claimed = await call(port, '/parcels/p1/claim', {
      method: 'POST',
      body: { at: '2026-10-01T12:00:00.000Z' },
    });
    assert.equal(claimed.body.status, 'claimed');
    assert.deepEqual(
      claimed.body.events.map((event) => event.type),
      ['arrived', 'notified', 'claimed'],
    );
    assert.equal((await call(port, '/shelves/s1')).body.used, 0);

    const list = await call(port, '/parcels');
    assert.equal(list.body.length, 1);
    assert.equal(list.body[0].residentName, 'Олена Коваль');
    assert.equal(list.body[0].shelfCode, 'A-1');

    const trace = lines.filter(
      (line) => line.businessProcessId === 'bp-receive',
    );
    assert.ok(trace.some((line) => line.message === 'request'));
    assert.ok(trace.some((line) => line.message === 'store.receive'));
    assert.ok(trace.some((line) => line.message === 'response'));
    assert.ok(trace.every((line) => line.businessProcessId === 'bp-receive'));
  });
});

test('listing parcels reads the store once', async () => {
  await withDesk(async ({ port, store }) => {
    await seed(port, { id: 's1', code: 'A-1', capacity: 3 });
    for (const id of ['p1', 'p2', 'p3']) {
      const created = await call(port, '/parcels', {
        method: 'POST',
        body: parcelBody(id),
      });
      assert.equal(created.status, 201);
    }
    store.resetReads();
    const list = await call(port, '/parcels');
    assert.equal(list.body.length, 3);
    assert.equal(list.body[0].residentName, 'Олена Коваль');
    assert.equal(store.reads(), 1);
  });
});

test('expire frees the shelf', async () => {
  await withDesk(async ({ port }) => {
    await seed(port);
    await call(port, '/parcels', { method: 'POST', body: parcelBody('p1') });
    const expired = await call(port, '/parcels/p1/expire', {
      method: 'POST',
      body: { at: '2026-10-08T10:00:00.000Z' },
    });
    assert.equal(expired.status, 200);
    assert.equal(expired.body.status, 'expired');
    assert.deepEqual(
      expired.body.events.map((event) => event.type),
      ['arrived', 'expired'],
    );
    assert.equal((await call(port, '/shelves/s1')).body.used, 0);
  });
});

test('a full shelf rejects the second parcel', async () => {
  await withDesk(async ({ port }) => {
    await seed(port);
    const first = await call(port, '/parcels', {
      method: 'POST',
      body: parcelBody('p1'),
    });
    assert.equal(first.status, 201);
    const second = await call(port, '/parcels', {
      method: 'POST',
      body: parcelBody('p2'),
    });
    assert.equal(second.status, 409);
    assert.equal(second.body.code, 'shelf_full');
    const list = await call(port, '/parcels');
    assert.equal(list.body.length, 1);
    assert.equal(list.body[0].events.length, 1);
    assert.equal((await call(port, '/shelves/s1')).body.used, 1);
  });
});

test('unknown resident does not create a parcel', async () => {
  await withDesk(async ({ port }) => {
    await call(port, '/shelves', {
      method: 'POST',
      body: { id: 's1', code: 'A-1', capacity: 1 },
    });
    const missing = await call(port, '/parcels', {
      method: 'POST',
      body: parcelBody('p1'),
    });
    assert.equal(missing.status, 404);
    assert.equal(missing.body.code, 'unknown_resident');
    assert.deepEqual((await call(port, '/parcels')).body, []);
  });
});

test('the same idempotency key does not claim twice', async () => {
  await withDesk(async ({ port }) => {
    await seed(port);
    await call(port, '/parcels', { method: 'POST', body: parcelBody('p1') });
    const first = await call(port, '/parcels/p1/claim', {
      method: 'POST',
      idempotencyKey: 'claim-p1',
      body: { at: '2026-10-01T12:00:00.000Z' },
    });
    const second = await call(port, '/parcels/p1/claim', {
      method: 'POST',
      idempotencyKey: 'claim-p1',
      body: { at: '2026-10-02T12:00:00.000Z' },
    });
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.deepEqual(second.body, first.body);
    assert.equal(second.body.events.length, 2);
    assert.equal((await call(port, '/shelves/s1')).body.used, 0);
  });
});

test('a store failure during intake does not take the slot', async () => {
  await withDesk(async ({ port, store }) => {
    await seed(port);
    store.failNext();
    const failed = await call(port, '/parcels', {
      method: 'POST',
      requestId: 'bp-fail',
      body: parcelBody('p1'),
    });
    assert.equal(failed.status, 503);
    assert.equal(failed.body.code, 'store_unavailable');
    assert.equal((await call(port, '/shelves/s1')).body.used, 0);
    assert.deepEqual((await call(port, '/parcels')).body, []);
  });
});

test('an idempotency key cannot be reused for another operation', async () => {
  await withDesk(async ({ port }) => {
    await seed(port);
    const received = await call(port, '/parcels', {
      method: 'POST',
      idempotencyKey: 'step-p1',
      body: parcelBody('p1'),
    });
    assert.equal(received.status, 201);
    const reused = await call(port, '/parcels/p1/claim', {
      method: 'POST',
      idempotencyKey: 'step-p1',
      body: { at: '2026-10-01T12:00:00.000Z' },
    });
    assert.equal(reused.status, 409);
    assert.equal(reused.body.code, 'idempotency_conflict');
    const parcel = await call(port, '/parcels/p1');
    assert.equal(parcel.body.status, 'received');
    assert.equal(parcel.body.events.length, 1);
    assert.equal((await call(port, '/shelves/s1')).body.used, 1);
  });
});

test('an illegal transition leaves status and ledger', async () => {
  await withDesk(async ({ port }) => {
    await seed(port);
    await call(port, '/parcels', { method: 'POST', body: parcelBody('p1') });
    await call(port, '/parcels/p1/claim', {
      method: 'POST',
      body: { at: '2026-10-01T12:00:00.000Z' },
    });
    const again = await call(port, '/parcels/p1/notify', {
      method: 'POST',
      body: { at: '2026-10-01T13:00:00.000Z' },
    });
    assert.equal(again.status, 409);
    assert.equal(again.body.code, 'illegal_transition');
    const parcel = await call(port, '/parcels/p1');
    assert.equal(parcel.body.status, 'claimed');
    assert.equal(parcel.body.events.length, 2);
    assert.equal((await call(port, '/shelves/s1')).body.used, 0);
  });
});

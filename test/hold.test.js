import assert from 'node:assert/strict';
import test from 'node:test';
import { requestContext } from '../src/context.js';
import { createHold } from '../src/services/hold.js';
import { createMemoryStore } from '../src/stores/memory.js';

function withContext(ctx, fn) {
  return requestContext.run(
    {
      businessProcessId: ctx.process ?? 'bp-hold',
      actor: ctx.actor,
      writeLog() {},
    },
    fn,
  );
}

function holdApp() {
  const store = createMemoryStore();
  const hold = createHold(store);
  return { store, hold };
}

async function expectProblem(fn, status, code) {
  await assert.rejects(fn, (error) => {
    assert.equal(error.status, status);
    assert.equal(error.code, code);
    return true;
  });
}

test('every hold write rejects when actor is missing', async () => {
  const { hold } = holdApp();
  const noActor = { process: 'bp-1', actor: undefined };
  await withContext(noActor, async () => {
    await expectProblem(
      () => hold.addResident({ id: 'r1', name: 'A', room: '1' }),
      401,
      'no_actor',
    );
    await expectProblem(
      () => hold.addShelf({ id: 's1', code: 'A-1', capacity: 1 }),
      401,
      'no_actor',
    );
    await expectProblem(
      () =>
        hold.receive({
          id: 'p1',
          residentId: 'r1',
          shelfId: 's1',
          carrierCode: 'NP',
          at: '2026-10-01T10:00:00.000Z',
        }),
      401,
      'no_actor',
    );
    await expectProblem(
      () => hold.notify({ id: 'p1', at: '2026-10-01T11:00:00.000Z' }),
      401,
      'no_actor',
    );
    await expectProblem(
      () => hold.claim({ id: 'p1', at: '2026-10-01T12:00:00.000Z' }),
      401,
      'no_actor',
    );
    await expectProblem(
      () => hold.expire({ id: 'p1', at: '2026-10-01T13:00:00.000Z' }),
      401,
      'no_actor',
    );
    await expectProblem(() => hold.parcel('p1'), 401, 'no_actor');
    await expectProblem(() => hold.parcels(), 401, 'no_actor');
    await expectProblem(() => hold.shelf('s1'), 401, 'no_actor');
  });
});

test('required fields and non-object bodies are rejected', async () => {
  const { hold } = holdApp();
  await withContext({ actor: 'desk' }, async () => {
    await expectProblem(() => hold.addResident(null), 400, 'bad_resident');
    await expectProblem(() => hold.addResident('x'), 400, 'bad_resident');
    await expectProblem(() => hold.addResident([]), 400, 'bad_resident');
    await expectProblem(
      () => hold.addResident({ id: 'r1', name: 'A' }),
      400,
      'bad_resident',
    );

    await expectProblem(() => hold.addShelf(null), 400, 'bad_shelf');
    await expectProblem(
      () => hold.addShelf({ id: 's1', code: 'A-1' }),
      400,
      'bad_shelf',
    );

    await expectProblem(() => hold.receive({}), 400, 'bad_parcel');
    await expectProblem(
      () =>
        hold.receive({
          id: 'p1',
          residentId: 'r1',
          shelfId: 's1',
          carrierCode: 'NP',
        }),
      400,
      'bad_parcel',
    );

    await expectProblem(() => hold.notify({ id: 'p1' }), 400, 'bad_parcel');
    await expectProblem(
      () => hold.claim({ at: '2026-10-01T12:00:00.000Z' }),
      400,
      'bad_parcel',
    );
    await expectProblem(() => hold.expire(null), 400, 'bad_parcel');
  });
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/index.js';

function seed() {
  const app = createApp();
  app.registry.addResident({ id: 'r1', name: 'Олена Коваль', room: '214' });
  app.registry.addShelf({ id: 's1', code: 'A-1', capacity: 1 });
  return app;
}

function receive(app, id, at) {
  return app.intake.receive({
    id,
    residentId: 'r1',
    shelfId: 's1',
    carrierCode: `NP-${id}`,
    at,
  });
}

test('receive, claim and expire update the shelf and the ledger', () => {
  const app = seed();
  receive(app, 'p1', '2026-10-01T10:00:00Z');
  assert.equal(app.registry.used('s1'), 1);

  app.claim.notify({ id: 'p1', at: '2026-10-01T11:00:00Z' });
  app.claim.claim({ id: 'p1', at: '2026-10-01T12:00:00Z' });
  assert.equal(app.parcel('p1').status, 'claimed');
  assert.equal(app.registry.used('s1'), 0);
  assert.deepEqual(
    app.ledger.all().map((event) => event.type),
    ['arrived', 'notified', 'claimed'],
  );

  receive(app, 'p2', '2026-10-02T10:00:00Z');
  app.claim.expire({ id: 'p2', at: '2026-10-09T10:00:00Z' });
  assert.equal(app.parcel('p2').status, 'expired');
  assert.equal(app.registry.used('s1'), 0);
  assert.deepEqual(
    app.ledger.all().map((event) => event.type),
    ['arrived', 'notified', 'claimed', 'arrived', 'expired'],
  );
});

test('a full shelf does not record a second parcel', () => {
  const app = seed();
  receive(app, 'p1', '2026-10-01T10:00:00Z');
  assert.throws(() => receive(app, 'p2', '2026-10-01T11:00:00Z'), /shelf full/);
  assert.equal(app.ledger.all().length, 1);
  assert.equal(app.registry.used('s1'), 1);
});

test('a claimed parcel cannot become notified', () => {
  const app = seed();
  receive(app, 'p1', '2026-10-01T10:00:00Z');
  app.claim.claim({ id: 'p1', at: '2026-10-01T12:00:00Z' });
  const events = app.ledger.all().length;
  const used = app.registry.used('s1');

  assert.throws(
    () => app.claim.notify({ id: 'p1', at: '2026-10-01T13:00:00Z' }),
    /illegal transition/,
  );
  assert.equal(app.parcel('p1').status, 'claimed');
  assert.equal(app.ledger.all().length, events);
  assert.equal(app.registry.used('s1'), used);
});

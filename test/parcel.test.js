import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STATUSES,
  TRANSITIONS,
  assertInitial,
  assertTransition,
} from '../src/domain/parcel.js';

const statuses = ['received', 'notified', 'claimed', 'expired'];
const allowed = new Set([
  'received->notified',
  'received->claimed',
  'received->expired',
  'notified->claimed',
  'notified->expired',
]);

test('the status table is exactly the spec', () => {
  assert.deepEqual([...STATUSES], statuses);
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(TRANSITIONS).map(([from, targets]) => [
        from,
        [...targets],
      ]),
    ),
    {
      received: ['notified', 'claimed', 'expired'],
      notified: ['claimed', 'expired'],
      claimed: [],
      expired: [],
    },
  );
});

test('every status pair matches the transition table', () => {
  assert.doesNotThrow(() => assertInitial('received'));
  for (const status of ['notified', 'claimed', 'expired', 'stored']) {
    assert.throws(
      () => assertInitial(status),
      (error) => error.message === `illegal initial status ${status}`,
    );
  }

  for (const from of statuses) {
    for (const to of [...statuses, 'other']) {
      const key = `${from}->${to}`;
      if (allowed.has(key)) {
        assert.doesNotThrow(() => assertTransition(from, to), key);
      } else {
        assert.throws(
          () => assertTransition(from, to),
          (error) => error.message === `illegal transition ${from} -> ${to}`,
          key,
        );
      }
    }
  }

  assert.throws(
    () => assertTransition('missing', 'received'),
    (error) => error.message === 'illegal transition missing -> received',
  );
});

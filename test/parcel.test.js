import assert from 'node:assert/strict';
import test from 'node:test';
import { assertTransition } from '../src/domain/parcel.js';

test('received can become notified', () => {
  assert.doesNotThrow(() => assertTransition('received', 'notified'));
});

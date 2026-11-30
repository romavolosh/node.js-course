import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/index.js';

test('app module loads', () => {
  const app = createApp();
  assert.equal(typeof app.intake.receive, 'function');
  assert.equal(typeof app.claim.claim, 'function');
  assert.equal(typeof app.claim.notify, 'function');
  assert.equal(typeof app.claim.expire, 'function');
});

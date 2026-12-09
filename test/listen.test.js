import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('stage processes default to listening on all interfaces', () => {
  const serve = readFileSync('scripts/serve.js', 'utf8');
  const edge = readFileSync('scripts/edge.js', 'utf8');
  assert.match(serve, /HOST\s*\?\?\s*'0\.0\.0\.0'/);
  assert.match(edge, /HOST\s*\?\?\s*'0\.0\.0\.0'/);
  assert.equal(serve.includes("listen(port, '127.0.0.1'"), false);
  assert.equal(edge.includes("listen(port, '127.0.0.1'"), false);
});

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const srcDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');

// A literal written into `status` bypasses the value that passed
// assertInitial or assertTransition.
const literalWrite = /\bstatus\s*(?::|=(?!=))\s*['"`]/;

test('no module writes a status literal into a parcel', () => {
  const offenders = [];
  for (const name of readdirSync(srcDir, { recursive: true })) {
    if (!String(name).endsWith('.js')) continue;
    const lines = readFileSync(join(srcDir, String(name)), 'utf8').split('\n');
    lines.forEach((line, index) => {
      if (literalWrite.test(line)) offenders.push(`${name}:${index + 1}`);
    });
  }
  assert.deepEqual(offenders, []);
});

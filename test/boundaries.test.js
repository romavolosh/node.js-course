import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function copyProject() {
  const dir = mkdtempSync(join(tmpdir(), 'hold-boundaries-'));
  for (const part of ['scripts', 'src', 'standards']) {
    cpSync(join(root, part), join(dir, part), { recursive: true });
  }
  return dir;
}

function check(dir) {
  return spawnSync(process.execPath, ['scripts/check-boundaries.js'], {
    cwd: dir,
    encoding: 'utf8',
  });
}

function prepend(file, line) {
  writeFileSync(file, `${line}\n${readFileSync(file, 'utf8')}`);
}

test('the current src passes the boundary check', () => {
  const dir = copyProject();
  try {
    assert.equal(check(dir).status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('intake importing claim without from fails', () => {
  const dir = copyProject();
  try {
    prepend(join(dir, 'src', 'intake.js'), "import './claim.js';");
    const result = check(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /intake\.js imports \[claim\.js, parcel\.js\]/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('claim re-exporting intake fails', () => {
  const dir = copyProject();
  try {
    appendFileSync(
      join(dir, 'src', 'claim.js'),
      "export { createIntake } from './intake.js';\n",
    );
    assert.equal(check(dir).status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a file in a src subfolder is checked too', () => {
  const dir = copyProject();
  try {
    mkdirSync(join(dir, 'src', 'extra'));
    writeFileSync(
      join(dir, 'src', 'extra', 'bridge.js'),
      "import '../claim.js';\n",
    );
    const result = check(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /extra\/bridge\.js/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

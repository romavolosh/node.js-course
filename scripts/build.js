import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skip = new Set(['node_modules', 'dist', 'reports']);

function walk(dir, acc) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || skip.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, acc);
    else if (name.endsWith('.js')) acc.push(path);
  }
}

const files = [];
walk(root, files);
files.sort();
if (files.length === 0) {
  console.error('build found no JavaScript files');
  process.exit(1);
}

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], {
    stdio: 'inherit',
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const rev = spawnSync('git', ['rev-parse', 'HEAD'], {
  cwd: root,
  encoding: 'utf8',
});
const sha = rev.status === 0 ? rev.stdout.trim() : 'unknown';
const dist = join(root, 'dist');
mkdirSync(dist, { recursive: true });
const body = {
  sha,
  files: files.map((file) => relative(root, file)),
};
const out = join(dist, 'build.json');
writeFileSync(out, `${JSON.stringify(body, null, 2)}\n`);
const written = JSON.parse(readFileSync(out, 'utf8'));
if (!Array.isArray(written.files) || written.files.length !== files.length) {
  console.error('dist/build.json does not list the checked files');
  process.exit(1);
}

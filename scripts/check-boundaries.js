import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const allowed = JSON.parse(
  readFileSync(join(root, 'standards', 'boundaries.json'), 'utf8'),
);
const srcDir = join(root, 'src');

function walk(dir, prefix = '') {
  const found = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(full).isDirectory()) {
      found.push(...walk(full, rel));
    } else if (name.endsWith('.js')) {
      found.push(rel);
    }
  }
  return found;
}

const files = walk(srcDir);
const expected = Object.keys(allowed).sort();

if (files.join() !== expected.join()) {
  console.error('src files do not match standards/boundaries.json');
  console.error(`src: ${files.join(', ')}`);
  console.error(`standard: ${expected.join(', ')}`);
  process.exit(1);
}

const fromRe = /from\s+['"]([^'"]+)['"]/g;
let failed = false;

function resolveImport(file, specifier) {
  const resolved = posix.normalize(posix.join(posix.dirname(file), specifier));
  if (resolved.startsWith('..') || !resolved.endsWith('.js')) return null;
  return resolved;
}

for (const file of files) {
  const text = readFileSync(join(srcDir, file), 'utf8');
  if (text.includes('require(') || text.includes('import(')) {
    console.error(`${file} uses require or dynamic import`);
    failed = true;
  }

  const local = [];
  for (const match of text.matchAll(fromRe)) {
    const specifier = match[1];
    if (specifier.startsWith('node:')) continue;
    if (specifier.startsWith('.')) {
      const resolved = resolveImport(file, specifier);
      if (!resolved) {
        console.error(`${file} imports ${specifier} outside src`);
        failed = true;
        continue;
      }
      local.push(resolved);
      continue;
    }
    local.push(specifier);
  }

  const want = [...allowed[file]].sort();
  const got = local.sort();
  if (want.join() !== got.join()) {
    console.error(
      `${file} imports [${got.join(', ')}] but standard allows [${want.join(', ')}]`,
    );
    failed = true;
  }
}

if (failed) process.exit(1);

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const allowed = JSON.parse(
  readFileSync(join(root, 'standards', 'boundaries.json'), 'utf8'),
);
const dependencies = JSON.parse(
  readFileSync(join(root, 'standards', 'dependencies.json'), 'utf8'),
).dependencies;
const srcDir = join(root, 'src');

function packageName(specifier) {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

function listJs(dir, prefix = '') {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      found.push(...listJs(join(dir, entry.name), rel));
    } else if (entry.name.endsWith('.js')) {
      found.push(rel);
    }
  }
  return found;
}

const files = listJs(srcDir).sort();
const expected = Object.keys(allowed).sort();

if (files.join() !== expected.join()) {
  console.error('src files do not match standards/boundaries.json');
  console.error(`src: ${files.join(', ')}`);
  console.error(`standard: ${expected.join(', ')}`);
  process.exit(1);
}

// `import x from '…'`, `export … from '…'` and a bare `import '…'`.
const importRe = /(?:\bfrom\s+|\bimport\s+)['"]([^'"]+)['"]/g;
let failed = false;

for (const file of files) {
  const text = readFileSync(join(srcDir, file), 'utf8');
  if (text.includes('require(') || text.includes('import(')) {
    console.error(`${file} uses require or dynamic import`);
    failed = true;
  }

  const local = [];
  for (const match of text.matchAll(importRe)) {
    const specifier = match[1];
    if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
      const name = packageName(specifier);
      if (!name.startsWith('node:') && !dependencies.includes(name)) {
        console.error(
          `${file} imports ${name}, which is not a runtime dependency in standards/dependencies.json`,
        );
        failed = true;
      }
      local.push(name);
      continue;
    }
    const target = posix.normalize(posix.join(posix.dirname(file), specifier));
    if (target.startsWith('../')) {
      console.error(`${file} imports ${specifier}, which is outside src`);
      failed = true;
      continue;
    }
    local.push(target);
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

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const allowed = JSON.parse(
  readFileSync(join(root, 'standards', 'boundaries.json'), 'utf8'),
);
const srcDir = join(root, 'src');
const files = readdirSync(srcDir)
  .filter((name) => name.endsWith('.js'))
  .sort();
const expected = Object.keys(allowed).sort();

if (files.join() !== expected.join()) {
  console.error('src files do not match standards/boundaries.json');
  console.error(`src: ${files.join(', ')}`);
  console.error(`standard: ${expected.join(', ')}`);
  process.exit(1);
}

const fromRe = /from\s+['"]([^'"]+)['"]/g;
let failed = false;

for (const file of files) {
  const text = readFileSync(join(srcDir, file), 'utf8');
  if (text.includes('require(') || text.includes('import(')) {
    console.error(`${file} uses require or dynamic import`);
    failed = true;
  }

  const local = [];
  for (const match of text.matchAll(fromRe)) {
    const specifier = match[1];
    if (!specifier.startsWith('./') || specifier.includes('..')) {
      console.error(`${file} imports ${specifier}; only a sibling is allowed`);
      failed = true;
      continue;
    }
    local.push(specifier.slice(2));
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

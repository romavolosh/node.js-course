import { readFileSync } from 'node:fs';

const limit = 4000;
const text = readFileSync('DEFENSE.md', 'utf8');
const required = [
  '## 1. Що і навіщо',
  '## 2. Топ-3 розбіжності',
  '## 3. Ключове рішення',
  '## 4. Перевірка',
  'adr/0001-module-boundaries.md',
  'make check',
  'make prove-hook',
];

for (const piece of required) {
  if (!text.includes(piece)) {
    console.error(`DEFENSE.md missing: ${piece}`);
    process.exit(1);
  }
}

const version = text.match(/\/version:\s*([0-9a-f]{7,40})/);
if (!version) {
  console.error('DEFENSE.md has no /version: <sha>');
  process.exit(1);
}

if (text.length > limit) {
  console.error(`DEFENSE.md is ${text.length} characters; limit is ${limit}`);
  process.exit(1);
}

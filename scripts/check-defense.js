import { readFileSync } from 'node:fs';

function requireText(file, pieces, limit) {
  const text = readFileSync(file, 'utf8');
  for (const piece of pieces) {
    if (!text.includes(piece)) {
      console.error(`${file} missing: ${piece}`);
      process.exit(1);
    }
  }
  if (!/\/version:\s*[0-9a-f]{7,40}/.test(text)) {
    console.error(`${file} has no /version: <sha>`);
    process.exit(1);
  }
  if (text.length > limit) {
    console.error(`${file} is ${text.length} characters; limit is ${limit}`);
    process.exit(1);
  }
}

requireText(
  'DEFENSE.md',
  [
    '## 1. Що і навіщо',
    '## 2. Топ-3 розбіжності',
    '## 3. Ключове рішення',
    '## 4. Перевірка',
    'adr/0001-module-boundaries.md',
    'make check',
    'make prove-hook',
  ],
  4000,
);

requireText(
  'DEFENSE-05.md',
  [
    '## 1. Що і навіщо',
    '## 2. Топ-3 розбіжності',
    '## 3. Ключове рішення',
    '## 4. Перевірка',
    'adr/0006-ledger.md',
    'make load',
    'make profile',
    'make server-profile',
    'reports/load.md',
    'reports/server-profile.md',
  ],
  4000,
);

requireText(
  'DEFENSE-04.md',
  [
    '## 1. Що і навіщо',
    '## 2. Топ-3 розбіжності',
    '## 3. Ключове рішення',
    '## 4. Перевірка',
    'adr/0005-release.md',
    'make test',
    'scripts/edge.js',
  ],
  4000,
);

requireText(
  'DEFENSE-03.md',
  [
    '## 1. Що і навіщо',
    '## 2. Топ-3 розбіжності',
    '## 3. Ключове рішення',
    '## 4. Перевірка',
    'make test',
    'make mutation',
    'reports/mutation.md',
  ],
  4000,
);

requireText(
  'DEFENSE-02.md',
  [
    '## 1. Що і навіщо',
    '## 2. Топ-3 розбіжності',
    '## 3. Ключове рішення',
    '## 4. Перевірка',
    'adr/0003-http-layers.md',
    'adr/0004-database.md',
    'make test-db',
    'make check',
  ],
  4000,
);

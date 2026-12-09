import { readFileSync, writeFileSync } from 'node:fs';

const CLASSES = new Set(['реальна прогалина', 'еквівалентний', 'прийнятний']);

const report = JSON.parse(readFileSync('reports/mutation.json', 'utf8'));
const classes = JSON.parse(
  readFileSync('reports/mutation-classes.json', 'utf8'),
);

const rows = [];
for (const [file, data] of Object.entries(report.files)) {
  for (const mutant of data.mutants) {
    const key = `${file}#${mutant.id}`;
    const classified = classes[key];
    if (!classified) {
      console.error(`missing classification for ${key}`);
      process.exit(1);
    }
    if (!CLASSES.has(classified.before) || !CLASSES.has(classified.after)) {
      console.error(`invalid class for ${key}`);
      process.exit(1);
    }
    const line = mutant.location?.start?.line ?? '?';
    const replacement = String(mutant.replacement ?? '')
      .replace(/\|/g, '\\|')
      .replace(/\n/g, ' ');
    rows.push({
      file,
      id: mutant.id,
      mutator: mutant.mutatorName,
      line,
      replacement,
      status: mutant.status,
      before: classified.before,
      after: classified.after,
    });
  }
}

rows.sort((a, b) =>
  a.file === b.file
    ? Number(a.id) - Number(b.id)
    : a.file.localeCompare(b.file),
);

const killed = rows.filter((row) => row.status === 'Killed').length;
const survived = rows.filter((row) => row.status === 'Survived').length;
const score =
  rows.length === 0 ? 0 : Math.round((killed / rows.length) * 10000) / 100;

const lines = [
  '# Мутації',
  '',
  `Мутантів: ${rows.length}. Убито: ${killed}. Вижило: ${survived}. Рахунок: ${score}%.`,
  '',
  'Команда: `make mutation`.',
  '',
  'Клас — один із: реальна прогалина, еквівалентний, прийнятний.',
  '«До» — розбір на момент виявлення; «після» — після виправлення критерію/тесту.',
  '',
  '| Файл | Id | Мутатор | Рядок | Заміна | Статус | Клас до | Клас після |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
];

for (const row of rows) {
  lines.push(
    `| \`${row.file}\` | ${row.id} | ${row.mutator} | ${row.line} | \`${row.replacement}\` | ${row.status} | ${row.before} | ${row.after} |`,
  );
}

lines.push('');
lines.push('## Покриття гілок');
lines.push('');
try {
  const coverage = JSON.parse(readFileSync('reports/coverage.json', 'utf8'));
  lines.push(
    `Гілки: **${coverage.branches}%** (рядки ${coverage.lines}%, функції ${coverage.functions}%). Деталі: \`reports/coverage.md\`.`,
  );
} catch {
  lines.push(
    'Покриття гілок ще не виміряне. Запусти `make mutation` або `node scripts/write-coverage-report.js`.',
  );
}
lines.push('');
writeFileSync('reports/mutation.md', `${lines.join('\n')}\n`);

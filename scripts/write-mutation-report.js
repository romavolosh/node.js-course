import { readFileSync, writeFileSync } from 'node:fs';

const report = JSON.parse(readFileSync('reports/mutation.json', 'utf8'));
const mutants = report.files['src/domain/parcel.js']?.mutants ?? [];
const survived = mutants.filter((mutant) => mutant.status === 'Survived');
const killed = mutants.filter((mutant) => mutant.status === 'Killed').length;
const score =
  mutants.length === 0
    ? 0
    : Math.round((killed / mutants.length) * 10000) / 100;

const lines = [
  '# Мутації domain/parcel',
  '',
  `Мутантів: ${mutants.length}. Убито: ${killed}. Вижило: ${survived.length}. Рахунок: ${score}%.`,
  '',
  'Команда: `make mutation`.',
  '',
];

if (survived.length === 0) {
  lines.push(
    'Вижилих немає. Порожні рядки статусів і зайвий елемент у кінцевому переході раніше виживали, бо тест ітерував експортований список, а не таблицю зі spec. Тепер таблиця порівняна з літералом.',
  );
} else {
  lines.push('## Вижилі');
  lines.push('');
  for (const mutant of survived) {
    lines.push(
      `- ${mutant.mutatorName} @ ${mutant.location?.start?.line ?? '?'}: ${mutant.statusReason ?? mutant.replacement ?? ''}`.trim(),
    );
  }
  lines.push('');
  lines.push(
    'Класифікація не проставлена автоматично: кожен рядок треба позначити як прогалину, еквівалентний або прийнятний.',
  );
}

writeFileSync('reports/mutation.md', `${lines.join('\n')}\n`);

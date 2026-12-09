import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('mutation.md is a class table for every mutant', () => {
  const md = readFileSync('reports/mutation.md', 'utf8');
  assert.match(
    md,
    /\| Файл \| Id \| Мутатор \| Рядок \| Заміна \| Статус \| Клас до \| Клас після \|/,
  );
  assert.match(md, /реальна прогалина/);
  assert.match(md, /прийнятний/);
  assert.match(md, /еквівалентний/);
  assert.match(md, /services\/hold\.js/);
  assert.match(md, /## Покриття гілок/);
  assert.match(md, /Гілки: \*\*\d+(\.\d+)?%\*\*/);
  const coverage = JSON.parse(readFileSync('reports/coverage.json', 'utf8'));
  assert.equal(typeof coverage.branches, 'number');
  const classes = JSON.parse(
    readFileSync('reports/mutation-classes.json', 'utf8'),
  );
  const report = JSON.parse(readFileSync('reports/mutation.json', 'utf8'));
  const config = JSON.parse(readFileSync('stryker.config.json', 'utf8'));
  assert.ok(config.mutate.includes('src/services/hold.js'));
  let mutants = 0;
  for (const [file, data] of Object.entries(report.files)) {
    for (const mutant of data.mutants) {
      mutants += 1;
      const row = classes[`${file}#${mutant.id}`];
      assert.ok(row, `class for ${file}#${mutant.id}`);
    }
  }
  assert.equal(Object.keys(classes).length, mutants);
  const bodyRows = md.split('\n').filter((line) => line.startsWith('| `src/'));
  assert.equal(bodyRows.length, mutants);
});

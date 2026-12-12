import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';

const outDir = 'reports/coverage-tmp';
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const run = spawnSync(
  './node_modules/.bin/c8',
  [
    '--all',
    '--src=src',
    '--exclude=src/db/**',
    '--exclude=src/stores/postgres.js',
    '--reporter=json-summary',
    '--reporter=text',
    '--reports-dir',
    outDir,
    '--check-coverage=false',
    'node',
    '--test',
    '--test-concurrency=1',
    'test/parcel.test.js',
    'test/api.test.js',
  ],
  { encoding: 'utf8' },
);

if (run.status !== 0) {
  console.error(run.stdout);
  console.error(run.stderr);
  process.exit(run.status ?? 1);
}

const summary = JSON.parse(
  readFileSync(`${outDir}/coverage-summary.json`, 'utf8'),
);
const total = summary.total;
const branches = total.branches.pct;
const lines = total.lines.pct;
const functions = total.functions.pct;
const statements = total.statements.pct;

const payload = {
  branches,
  lines,
  functions,
  statements,
  command:
    'c8 node --test test/parcel.test.js test/api.test.js (src без postgres)',
};

writeFileSync('reports/coverage.json', `${JSON.stringify(payload, null, 2)}\n`);

const md = [
  '# Покриття',
  '',
  `Гілки: **${branches}%**. Рядки: ${lines}%. Функції: ${functions}%. Інструкції: ${statements}%.`,
  '',
  `Команда: \`${payload.command}\`.`,
  '',
  "Вимірювання — `c8` по unit і HTTP на пам'яті. База в цей прогін не входить:",
  'гілки SQL інакше змішували б покриття політики статусів із драйвером.',
  '',
];
writeFileSync('reports/coverage.md', `${md.join('\n')}\n`);
console.log(`branches=${branches}%`);

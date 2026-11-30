import { readFileSync } from 'node:fs';

const limit = 4500;
const text = readFileSync('spec.md', 'utf8');
const headings = [
  '## Мета',
  '## Поза межами',
  '## Модулі',
  '## Дані',
  '## Сценарії',
  '## Критерії прийняття',
];

for (const heading of headings) {
  if (!text.includes(heading)) {
    console.error(`spec.md missing heading: ${heading}`);
    process.exit(1);
  }
}

if (text.length > limit) {
  console.error(`spec.md is ${text.length} characters; limit is ${limit}`);
  process.exit(1);
}

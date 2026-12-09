import { execFileSync } from 'node:child_process';

const pattern =
  /^(feat|fix|docs|test|chore|refactor|build|ci|perf|style|revert)(\([^)]+\))?: \S/;
const range = process.env.COMMIT_RANGE ?? '';

if (!range || /^0+\.\./.test(range)) {
  console.log('commit range skipped');
  process.exit(0);
}

let subjects;
try {
  subjects = execFileSync('git', ['log', '--format=%s', range], {
    encoding: 'utf8',
  });
} catch (error) {
  console.error(error.stderr?.toString() || error.message);
  process.exit(1);
}

const lines = subjects.split('\n').filter(Boolean);
const bad = lines.filter(
  (subject) => !subject.startsWith('Merge ') && !pattern.test(subject),
);
if (bad.length > 0) {
  for (const subject of bad) {
    console.error(`not a conventional commit: ${subject}`);
  }
  process.exit(1);
}

console.log(`conventional commits ok (${lines.length})`);

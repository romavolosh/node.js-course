import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const allowed = JSON.parse(readFileSync('standards/dependencies.json', 'utf8'));

function names(block) {
  return Object.keys(block ?? {}).sort();
}

function same(label, actual, expected) {
  const want = [...expected].sort();
  if (actual.join() === want.join()) return true;
  const left = actual.join(', ') || '(none)';
  const right = want.join(', ') || '(none)';
  console.error(
    `${label}: package.json has [${left}], standard allows [${right}]`,
  );
  return false;
}

const ok =
  same('dependencies', names(pkg.dependencies), allowed.dependencies) &&
  same('devDependencies', names(pkg.devDependencies), allowed.devDependencies);

if (!ok) process.exit(1);

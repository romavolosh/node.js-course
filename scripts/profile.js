import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';

const chrome =
  process.env.CHROME_PATH ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const database =
  process.env.DATABASE_URL ?? 'postgres://hold:hold@127.0.0.1:55432/hold';

function reservePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

const port = await reservePort();
const child = spawn(process.execPath, ['scripts/serve.js'], {
  env: {
    ...process.env,
    DATABASE_URL: database,
    PORT: String(port),
    GIT_SHA: 'profile',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
await new Promise((resolve, reject) => {
  let output = '';
  const timer = setTimeout(
    () => reject(new Error(output || 'no listen')),
    8000,
  );
  child.stdout.on('data', (chunk) => {
    output += chunk.toString();
    if (output.includes('"message":"listen"')) {
      clearTimeout(timer);
      resolve();
    }
  });
  child.stderr.on('data', (chunk) => {
    output += chunk.toString();
  });
});

const dir = mkdtempSync(join(tmpdir(), 'hold-lh-'));
const jsonPath = join(dir, 'lighthouse.json');
const run = spawn(
  'npx',
  [
    '--yes',
    'lighthouse',
    `http://127.0.0.1:${port}/desk`,
    '--only-categories=performance',
    `--output-path=${jsonPath}`,
    '--output=json',
    '--chrome-flags=--headless=new',
    '--quiet',
  ],
  { env: { ...process.env, CHROME_PATH: chrome }, stdio: 'inherit' },
);
const code = await new Promise((resolve) => run.once('exit', resolve));
child.kill('SIGTERM');
if (code !== 0) process.exit(code ?? 1);

const report = JSON.parse(readFileSync(jsonPath, 'utf8'));
const score = report.categories.performance.score;
const audits = [
  'first-contentful-paint',
  'largest-contentful-paint',
  'total-blocking-time',
  'cumulative-layout-shift',
  'speed-index',
];
const lines = audits.map((id) => {
  const audit = report.audits[id];
  return `- ${audit.title}: ${audit.displayValue}`;
});
const text = `# Профіль сторінки /desk

Performance ${score}. Команда: \`make profile\`.
Сторінка не вантажить список посилок, тож вона не є вузьким місцем зі звіту \`make load\`.

${lines.join('\n')}
`;
writeFileSync('reports/lighthouse.md', text);
rmSync(dir, { recursive: true, force: true });
process.stdout.write(text);

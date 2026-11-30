import { execFileSync, spawn } from 'node:child_process';
import { existsSync, symlinkSync } from 'node:fs';

const work = process.env.STAGE_WORKTREE ?? '/tmp/hold-stage';
const port = process.env.PORT ?? '3000';
const database =
  process.env.DATABASE_URL ?? 'postgres://hold:hold@127.0.0.1:55432/hold';

function git(args, cwd = process.cwd()) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function sync() {
  git(['fetch', 'origin', 'main']);
  if (!existsSync(`${work}/.git`)) {
    git(['worktree', 'add', '--detach', work, 'origin/main']);
  } else {
    git(['reset', '--hard', 'origin/main'], work);
  }
  const modules = `${work}/node_modules`;
  if (!existsSync(modules)) {
    symlinkSync(`${process.cwd()}/node_modules`, modules);
  }
  return git(['rev-parse', 'HEAD'], work);
}

let child;
let sha = '';

function start(next) {
  if (child && child.exitCode === null) child.kill('SIGTERM');
  child = spawn(process.execPath, ['scripts/serve.js'], {
    cwd: work,
    env: {
      ...process.env,
      DATABASE_URL: database,
      PORT: port,
      GIT_SHA: next,
    },
    stdio: 'inherit',
  });
  sha = next;
  console.log(JSON.stringify({ message: 'stage', sha: next }));
}

async function tick() {
  const next = sync();
  if (next !== sha) start(next);
}

await tick();
setInterval(() => {
  tick().catch((error) => {
    console.error(error.message);
  });
}, 15000);

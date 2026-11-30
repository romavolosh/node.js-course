import { spawnSync } from 'node:child_process';
import pg from 'pg';

const connectionString =
  process.env.DATABASE_URL ?? 'postgres://hold:hold@127.0.0.1:55432/hold';

async function probe() {
  const client = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 2000,
  });
  await client.connect();
  await client.query('SELECT now()');
  await client.end();
}

try {
  await probe();
} catch {
  const started = spawnSync('docker', ['compose', 'up', '-d', '--wait'], {
    stdio: 'inherit',
  });
  if (started.status !== 0) {
    console.error('database is not listening on port 55432');
    process.exit(1);
  }
  try {
    await probe();
  } catch {
    console.error('database is not listening on port 55432');
    process.exit(1);
  }
}

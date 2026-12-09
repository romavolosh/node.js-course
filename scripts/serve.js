import { applySchema, openPool } from '../src/db/pool.js';
import { createApp } from '../src/index.js';
import { createPostgresStore } from '../src/stores/postgres.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

let pool;
try {
  pool = await openPool(connectionString);
  await applySchema(pool);
} catch {
  console.error(
    JSON.stringify({ message: 'database unavailable', result: 'fail' }),
  );
  process.exit(1);
}

const app = createApp({
  store: createPostgresStore(pool),
  version: process.env.GIT_SHA || 'dev',
});
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '0.0.0.0';
app.server.listen(port, host, () => {
  const bound = app.server.address();
  console.log(
    JSON.stringify({
      message: 'listen',
      host: bound.address,
      port: bound.port,
    }),
  );
});

import { createPool } from '../src/db/pool.js';
import { createApp } from '../src/index.js';
import { createPostgresStore } from '../src/stores/postgres.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const pool = createPool(connectionString);
const store = createPostgresStore(pool);
try {
  await store.ping();
} catch {
  await pool.end().catch(() => {});
  console.error(
    JSON.stringify({ message: 'database unavailable', result: 'fail' }),
  );
  process.exit(1);
}

const app = createApp({ store });
const port = Number(process.env.PORT ?? 3000);
app.server.listen(port, '127.0.0.1', () => {
  console.log(JSON.stringify({ message: 'listen', port }));
});

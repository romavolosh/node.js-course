import { openPool } from '../src/db/pool.js';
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
} catch {
  console.error(
    JSON.stringify({ message: 'database unavailable', result: 'fail' }),
  );
  process.exit(1);
}

const app = createApp({ store: createPostgresStore(pool) });
const port = Number(process.env.PORT ?? 3000);
app.server.listen(port, '127.0.0.1', () => {
  const bound = app.server.address();
  console.log(JSON.stringify({ message: 'listen', port: bound.port }));
});

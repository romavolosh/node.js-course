import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { requestContext } from '../context.js';
import { log } from '../log.js';

export async function openPool(connectionString) {
  const pool = new pg.Pool({
    connectionString,
    max: 4,
    connectionTimeoutMillis: 2000,
  });
  try {
    await requestContext.run(
      { businessProcessId: 'startup', actor: 'boot' },
      async () => {
        const client = await pool.connect();
        try {
          log('info', 'db.query', { op: 'SELECT now()', result: 'start' });
          await client.query('SELECT now()');
          log('info', 'db.query', { op: 'SELECT now()', result: 'ok' });
        } finally {
          client.release();
        }
      },
    );
  } catch (error) {
    await pool.end();
    throw error;
  }
  return pool;
}

export async function applySchema(pool) {
  const file = join(dirname(fileURLToPath(import.meta.url)), 'schema.sql');
  const client = await pool.connect();
  try {
    await client.query(readFileSync(file, 'utf8'));
  } finally {
    client.release();
  }
}

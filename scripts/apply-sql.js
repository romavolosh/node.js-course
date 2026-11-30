import { readFileSync } from 'node:fs';
import pg from 'pg';

const file = process.argv[2];
const each = process.argv.includes('--each');
const connectionString = process.env.DATABASE_URL;

if (!file || !connectionString) {
  console.error(
    'usage: DATABASE_URL=... node scripts/apply-sql.js <file> [--each]',
  );
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  connectionTimeoutMillis: 2000,
});
await client.connect();
try {
  const sql = readFileSync(file, 'utf8');
  const statements = each
    ? sql
        .split(/;\s*(?:\n|$)/)
        .map((statement) => statement.trim())
        .filter((statement) => statement && !statement.startsWith('--'))
    : [sql];
  for (const statement of statements) {
    await client.query(statement);
  }
} finally {
  await client.end();
}

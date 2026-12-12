import pg from 'pg';

export function createPool(connectionString) {
  return new pg.Pool({
    connectionString,
    max: 4,
    connectionTimeoutMillis: 2000,
  });
}

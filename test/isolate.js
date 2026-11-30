import pg from 'pg';

function assertName(name) {
  if (!/^hold_t_\d+_\d+$/.test(name)) {
    throw new Error(`refusing database name ${name}`);
  }
}

export async function createTestDatabase(adminUrl) {
  const name = `hold_t_${process.pid}_${Date.now()}`;
  assertName(name);
  const admin = new pg.Client({
    connectionString: adminUrl,
    connectionTimeoutMillis: 2000,
  });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();
  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  return { name, connectionString: url.toString() };
}

export async function dropTestDatabase(adminUrl, name) {
  assertName(name);
  const admin = new pg.Client({
    connectionString: adminUrl,
    connectionTimeoutMillis: 2000,
  });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await admin.end();
}

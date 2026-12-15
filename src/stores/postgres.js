import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertInitial, assertTransition } from '../domain/parcel.js';
import { sql } from '../db/sql.js';
import { problem } from '../errors.js';
import { log } from '../log.js';

const schemaFile = join(
  dirname(fileURLToPath(import.meta.url)),
  '../db/schema.sql',
);

function present(row, events) {
  return {
    id: row.id,
    residentId: row.resident_id,
    shelfId: row.shelf_id,
    carrierCode: row.carrier_code,
    status: row.status,
    receivedAt: new Date(row.received_at).toISOString(),
    residentName: row.resident_name,
    shelfCode: row.shelf_code,
    events: events.map((event) => ({
      type: event.type,
      at: new Date(event.at).toISOString(),
    })),
  };
}

function mapError(error) {
  if (Number.isInteger(error.status)) return error;
  if (error.code === '23505') {
    return problem(409, 'duplicate', 'duplicate key');
  }
  if (error.code === '23514' || error.code === '22P02') {
    return problem(400, 'bad_value', 'value rejected by the database');
  }
  return problem(503, 'store_unavailable', 'store unavailable');
}

export function createPostgresStore(pool) {
  let queries = 0;
  let broken = false;
  let killAfterQueries = null;

  async function query(client, statement) {
    queries += 1;
    const op = statement.text.replace(/\s+/g, ' ').trim().slice(0, 80);
    log('info', 'db.query', { op, result: 'start' });
    try {
      const result = await client.query(statement.text, statement.values);
      log('info', 'db.query', { op, result: 'ok', rowCount: result.rowCount });
      if (killAfterQueries !== null) {
        killAfterQueries -= 1;
        if (killAfterQueries === 0) {
          killAfterQueries = null;
          const pid = (await client.query('SELECT pg_backend_pid() AS pid'))
            .rows[0].pid;
          const killer = await pool.connect();
          try {
            await killer.query('SELECT pg_terminate_backend($1)', [pid]);
          } finally {
            killer.release();
          }
        }
      }
      return result;
    } catch (error) {
      log('error', 'db.query', { op, result: 'fail' });
      throw error;
    }
  }

  async function tx(work) {
    let client;
    try {
      client = await pool.connect();
    } catch (error) {
      throw mapError(error);
    }
    // Обірваний бекенд шле 'error' у клієнт - глушимо, щоб не зірвати HTTP.
    const ignoreClientError = () => {};
    client.on('error', ignoreClientError);
    let failed = false;
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      failed = true;
      try {
        await client.query('ROLLBACK');
      } catch {
        log('error', 'db.rollback', { result: 'fail' });
      }
      throw mapError(error);
    } finally {
      client.removeListener('error', ignoreClientError);
      try {
        // true = знищити клієнт, не повертати в пул після terminate.
        client.release(failed);
      } catch {
        log('error', 'db.release', { result: 'fail' });
      }
    }
  }

  async function lockKey(client, key) {
    if (!key) return;
    await query(client, sql`SELECT pg_advisory_xact_lock(hashtext(${key}))`);
  }

  async function replay(client, operation, key) {
    if (!key) return null;
    const found = await query(
      client,
      sql`SELECT operation, response FROM idempotency WHERE key = ${key}`,
    );
    if (found.rowCount === 0) return null;
    const row = found.rows[0];
    if (row.operation !== operation) {
      throw problem(
        409,
        'idempotency_conflict',
        'idempotency key is already used',
      );
    }
    log('info', 'store.replay', { operation, result: 'ok' });
    return row.response;
  }

  async function remember(client, operation, key, body) {
    if (key) {
      await query(
        client,
        sql`INSERT INTO idempotency (key, operation, response)
            VALUES (${key}, ${operation}, ${JSON.stringify(body)}::jsonb)`,
      );
    }
    return body;
  }

  async function loadParcel(client, id) {
    const found = await query(
      client,
      sql`SELECT p.id, p.resident_id, p.shelf_id, p.carrier_code, p.status,
                 p.received_at, r.name AS resident_name, s.code AS shelf_code
          FROM parcels p
          JOIN residents r ON r.id = p.resident_id
          JOIN shelves s ON s.id = p.shelf_id
          WHERE p.id = ${id}`,
    );
    if (found.rowCount === 0) {
      throw problem(404, 'unknown_parcel', `unknown parcel ${id}`);
    }
    const events = await query(
      client,
      sql`SELECT type, at FROM events WHERE parcel_id = ${id} ORDER BY id`,
    );
    return present(found.rows[0], events.rows);
  }

  async function change(operation, eventType, to, input) {
    log('info', `store.${operation}`, { parcelId: input.id, result: 'start' });
    return tx(async (client) => {
      await lockKey(client, input.idempotencyKey);
      const cached = await replay(client, operation, input.idempotencyKey);
      if (cached) return cached;
      const found = await query(
        client,
        sql`SELECT p.id, p.status, p.shelf_id
            FROM parcels p
            WHERE p.id = ${input.id}
            FOR UPDATE`,
      );
      if (found.rowCount === 0) {
        throw problem(404, 'unknown_parcel', `unknown parcel ${input.id}`);
      }
      const row = found.rows[0];
      try {
        assertTransition(row.status, to);
      } catch (error) {
        throw problem(409, 'illegal_transition', error.message);
      }
      if (to === 'claimed' || to === 'expired') {
        const freed = await query(
          client,
          sql`UPDATE shelves SET used = used - 1
              WHERE id = ${row.shelf_id} AND used > 0
              RETURNING used`,
        );
        if (freed.rowCount === 0) {
          throw problem(
            409,
            'shelf_empty',
            `shelf has no parcel ${row.shelf_id}`,
          );
        }
      }
      await query(
        client,
        sql`UPDATE parcels SET status = ${to} WHERE id = ${input.id}`,
      );
      await query(
        client,
        sql`INSERT INTO events (parcel_id, type, at)
            VALUES (${input.id}, ${eventType}, ${input.at})`,
      );
      const body = await loadParcel(client, input.id);
      log('info', `store.${operation}`, { parcelId: input.id, result: 'ok' });
      return remember(client, operation, input.idempotencyKey, body);
    });
  }

  return {
    queries() {
      return queries;
    },

    resetQueries() {
      queries = 0;
    },

    failNext() {
      broken = true;
    },

    /** Обірвати бекенд після N успішних query у поточному кроці (тест збою посеред tx). */
    killBackendAfterQueries(count) {
      killAfterQueries = count;
    },

    async ping() {
      const client = await pool.connect();
      try {
        await query(client, sql`SELECT now()`);
      } finally {
        client.release();
      }
    },

    async applySchema() {
      const client = await pool.connect();
      try {
        const text = readFileSync(schemaFile, 'utf8');
        log('info', 'db.query', { op: 'applySchema', result: 'start' });
        await client.query(text);
        log('info', 'db.query', { op: 'applySchema', result: 'ok' });
      } catch (error) {
        log('error', 'db.query', { op: 'applySchema', result: 'fail' });
        throw error;
      } finally {
        client.release();
      }
    },

    async addResident(input) {
      log('info', 'store.addResident', {
        residentId: input.id,
        result: 'start',
      });
      return tx(async (client) => {
        await query(
          client,
          sql`INSERT INTO residents (id, name, room)
              VALUES (${input.id}, ${input.name}, ${input.room})`,
        );
        log('info', 'store.addResident', {
          residentId: input.id,
          result: 'ok',
        });
        return { id: input.id, name: input.name, room: input.room };
      });
    },

    async addShelf(input) {
      log('info', 'store.addShelf', { shelfId: input.id, result: 'start' });
      if (!Number.isInteger(input.capacity) || input.capacity < 1) {
        throw problem(400, 'bad_shelf', 'capacity must be a positive integer');
      }
      return tx(async (client) => {
        const inserted = await query(
          client,
          sql`INSERT INTO shelves (id, code, capacity)
              VALUES (${input.id}, ${input.code}, ${input.capacity})
              RETURNING id, code, capacity, used`,
        );
        const row = inserted.rows[0];
        log('info', 'store.addShelf', { shelfId: input.id, result: 'ok' });
        return {
          id: row.id,
          code: row.code,
          capacity: row.capacity,
          used: row.used,
        };
      });
    },

    async receive(input) {
      log('info', 'store.receive', { parcelId: input.id, result: 'start' });
      return tx(async (client) => {
        await lockKey(client, input.idempotencyKey);
        const cached = await replay(client, 'receive', input.idempotencyKey);
        if (cached) return cached;
        const resident = await query(
          client,
          sql`SELECT id FROM residents WHERE id = ${input.residentId}`,
        );
        if (resident.rowCount === 0) {
          throw problem(
            404,
            'unknown_resident',
            `unknown resident ${input.residentId}`,
          );
        }
        const shelf = await query(
          client,
          sql`SELECT id, code FROM shelves WHERE id = ${input.shelfId} FOR UPDATE`,
        );
        if (shelf.rowCount === 0) {
          throw problem(404, 'unknown_shelf', `unknown shelf ${input.shelfId}`);
        }
        try {
          assertInitial('received');
        } catch (error) {
          throw problem(400, 'bad_status', error.message);
        }
        const taken = await query(
          client,
          sql`UPDATE shelves SET used = used + 1
              WHERE id = ${input.shelfId} AND used < capacity
              RETURNING used`,
        );
        if (taken.rowCount === 0) {
          throw problem(409, 'shelf_full', `shelf full ${input.shelfId}`);
        }
        if (broken) {
          broken = false;
          log('error', 'store.receive', { parcelId: input.id, result: 'fail' });
          throw problem(503, 'store_unavailable', 'store unavailable');
        }
        await query(
          client,
          sql`INSERT INTO parcels (
                id, resident_id, shelf_id, carrier_code, status, received_at
              ) VALUES (
                ${input.id}, ${input.residentId}, ${input.shelfId},
                ${input.carrierCode}, 'received', ${input.at}
              )`,
        );
        await query(
          client,
          sql`INSERT INTO events (parcel_id, type, at)
              VALUES (${input.id}, 'arrived', ${input.at})`,
        );
        const body = await loadParcel(client, input.id);
        log('info', 'store.receive', { parcelId: input.id, result: 'ok' });
        return remember(client, 'receive', input.idempotencyKey, body);
      });
    },

    notify(input) {
      return change('notify', 'notified', 'notified', input);
    },

    claim(input) {
      return change('claim', 'claimed', 'claimed', input);
    },

    expire(input) {
      return change('expire', 'expired', 'expired', input);
    },

    async getParcel(id) {
      log('info', 'store.getParcel', { parcelId: id, result: 'ok' });
      return tx((client) => loadParcel(client, id));
    },

    async listParcels() {
      log('info', 'store.listParcels', { result: 'ok' });
      return tx(async (client) => {
        const found = await query(
          client,
          sql`SELECT p.id, p.resident_id, p.shelf_id, p.carrier_code, p.status,
                     p.received_at, r.name AS resident_name, s.code AS shelf_code,
                     COALESCE(
                       json_agg(
                         json_build_object('type', e.type, 'at', e.at)
                         ORDER BY e.id
                       ) FILTER (WHERE e.id IS NOT NULL),
                       '[]'::json
                     ) AS events
              FROM parcels p
              JOIN residents r ON r.id = p.resident_id
              JOIN shelves s ON s.id = p.shelf_id
              LEFT JOIN events e ON e.parcel_id = p.id
              GROUP BY p.id, r.name, s.code
              ORDER BY p.received_at, p.id`,
        );
        return found.rows.map((row) => present(row, row.events));
      });
    },

    async getShelf(id) {
      log('info', 'store.getShelf', { shelfId: id, result: 'ok' });
      return tx(async (client) => {
        const found = await query(
          client,
          sql`SELECT id, code, capacity, used FROM shelves WHERE id = ${id}`,
        );
        if (found.rowCount === 0) {
          throw problem(404, 'unknown_shelf', `unknown shelf ${id}`);
        }
        const row = found.rows[0];
        return {
          id: row.id,
          code: row.code,
          capacity: row.capacity,
          used: row.used,
        };
      });
    },
  };
}

import { problem } from '../errors.js';

function header(req, name) {
  const value = req.headers[name];
  return Array.isArray(value) ? value[0] : value;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (raw.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(problem(400, 'bad_json', 'body must be json'));
      }
    });
    req.on('error', () =>
      reject(problem(400, 'bad_json', 'body must be json')),
    );
  });
}

export async function dispatch(hold, req) {
  const url = new URL(req.url, 'http://127.0.0.1');
  const method = req.method ?? 'GET';
  const idempotencyKey = header(req, 'idempotency-key');

  if (method === 'POST' && url.pathname === '/residents') {
    return { status: 201, body: await hold.addResident(await readBody(req)) };
  }
  if (method === 'POST' && url.pathname === '/shelves') {
    return { status: 201, body: await hold.addShelf(await readBody(req)) };
  }
  if (method === 'POST' && url.pathname === '/parcels') {
    const body = await readBody(req);
    return {
      status: 201,
      body: await hold.receive({ ...body, idempotencyKey }),
    };
  }

  const action = url.pathname.match(
    /^\/parcels\/([^/]+)\/(notify|claim|expire)$/,
  );
  if (method === 'POST' && action) {
    const body = await readBody(req);
    const id = decodeURIComponent(action[1]);
    const result = await hold[action[2]]({ ...body, id, idempotencyKey });
    return { status: 200, body: result };
  }

  const parcel = url.pathname.match(/^\/parcels\/([^/]+)$/);
  if (method === 'GET' && parcel) {
    return {
      status: 200,
      body: await hold.parcel(decodeURIComponent(parcel[1])),
    };
  }
  if (method === 'GET' && url.pathname === '/parcels') {
    const rawLimit = url.searchParams.get('limit');
    const rawOffset = url.searchParams.get('offset');
    const limit = rawLimit === null ? 100 : Number(rawLimit);
    const offset = rawOffset === null ? 0 : Number(rawOffset);
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 5000 ||
      !Number.isInteger(offset) ||
      offset < 0
    ) {
      throw problem(400, 'bad_page', 'limit and offset must be valid integers');
    }
    return { status: 200, body: await hold.parcels({ limit, offset }) };
  }

  const shelf = url.pathname.match(/^\/shelves\/([^/]+)$/);
  if (method === 'GET' && shelf) {
    return {
      status: 200,
      body: await hold.shelf(decodeURIComponent(shelf[1])),
    };
  }

  throw problem(
    404,
    'unknown_route',
    `unknown route ${method} ${url.pathname}`,
  );
}

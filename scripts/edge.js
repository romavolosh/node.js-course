import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const blue = process.env.BLUE_URL;
const green = process.env.GREEN_URL;
const activeFile = process.env.ACTIVE_FILE;
const port = Number(process.env.EDGE_PORT ?? 8080);

if (!blue || !green || !activeFile) {
  console.error('BLUE_URL, GREEN_URL and ACTIVE_FILE are required');
  process.exit(1);
}

const forward = ['x-actor', 'x-request-id', 'idempotency-key', 'content-type'];
let current = '';

function preferred() {
  try {
    const color = readFileSync(activeFile, 'utf8').trim();
    return color === 'green' ? green : blue;
  } catch {
    return blue;
  }
}

async function ready(url) {
  try {
    const response = await fetch(`${url}/version`, {
      signal: AbortSignal.timeout(500),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function choose() {
  const next = preferred();
  if (await ready(next)) {
    current = next;
    return next;
  }
  if (current && (await ready(current))) return current;
  return '';
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  const target = await choose();
  if (!target) {
    res.writeHead(503, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'no ready color' }));
    return;
  }
  const headers = {};
  for (const name of forward) {
    const value = req.headers[name];
    if (typeof value === 'string') headers[name] = value;
  }
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const response = await fetch(`${target}${req.url}`, {
    method: req.method,
    headers,
    body: hasBody ? await readBody(req) : undefined,
  });
  const body = Buffer.from(await response.arrayBuffer());
  res.writeHead(response.status, {
    'content-type':
      response.headers.get('content-type') ?? 'application/json; charset=utf-8',
  });
  res.end(body);
});

const host = process.env.HOST ?? '0.0.0.0';
server.listen(port, host, () => {
  const bound = server.address();
  console.log(
    JSON.stringify({ message: 'edge', host: bound.address, port: bound.port }),
  );
});

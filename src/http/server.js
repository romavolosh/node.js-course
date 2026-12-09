import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { requestContext } from '../context.js';
import { log } from '../log.js';
import { dispatch } from './routes.js';

function header(req, name) {
  const value = req.headers[name];
  return Array.isArray(value) ? value[0] : value;
}

function send(res, status, body, businessProcessId) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'x-business-process-id': businessProcessId,
  });
  res.end(JSON.stringify(body));
}

export function createHttpServer({ hold, writeLog, version = 'dev' }) {
  return createServer((req, res) => {
    const businessProcessId = header(req, 'x-request-id') || randomUUID();
    const actor = header(req, 'x-actor');
    requestContext.run({ businessProcessId, actor, writeLog }, async () => {
      try {
        log('info', 'request', { method: req.method, url: req.url });
        const path = req.url.split('?')[0];
        if (req.method === 'GET' && path === '/version') {
          log('info', 'response', { status: 200, result: 'ok' });
          send(res, 200, { sha: version }, businessProcessId);
          return;
        }
        if (req.method === 'GET' && path === '/desk') {
          log('info', 'response', { status: 200, result: 'ok' });
          res.writeHead(200, {
            'content-type': 'text/html; charset=utf-8',
            'x-business-process-id': businessProcessId,
          });
          res.end(`<!doctype html>
<html lang="uk">
<head>
  <meta charset="utf-8">
  <title>Hold</title>
</head>
<body>
  <h1>Стійка Hold</h1>
  <p>Журнал посилок. Версія <span id="sha"></span>.</p>
  <script>
    fetch('/version').then((response) => response.json()).then((body) => {
      document.querySelector('#sha').textContent = body.sha;
    });
  </script>
</body>
</html>`);
          return;
        }
        const result = await dispatch(hold, req);
        log('info', 'response', { status: result.status, result: 'ok' });
        send(res, result.status, result.body, businessProcessId);
      } catch (error) {
        const status = Number.isInteger(error.status) ? error.status : 500;
        const code = error.code ?? 'internal';
        log('error', 'response', { status, code, result: 'fail' });
        send(res, status, { error: error.message, code }, businessProcessId);
      }
    });
  });
}

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createApp } from '../src/index.js';

function reservePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

function listen(app) {
  return new Promise((resolve) => {
    app.server.listen(0, '127.0.0.1', () => resolve(app.server.address().port));
  });
}

function startEdge(env) {
  const child = spawn(process.execPath, ['scripts/edge.js'], {
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const ready = new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => {
      reject(new Error(output || 'edge did not listen'));
    }, 8000);
    const onData = (chunk) => {
      output += chunk.toString();
      const match = output.match(/"port":(\d+)/);
      if (match) {
        clearTimeout(timer);
        resolve(Number(match[1]));
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`edge exited ${code}: ${output}`));
    });
  });
  return { child, ready };
}

test('traffic stays on the ready color until the next one answers', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hold-edge-'));
  const activeFile = join(dir, 'active');
  writeFileSync(activeFile, 'blue\n');
  const blue = createApp({ version: 'blue-sha' });
  const green = createApp({ version: 'green-sha' });
  const bluePort = await listen(blue);
  const greenPort = await reservePort();
  const edge = startEdge({
    BLUE_URL: `http://127.0.0.1:${bluePort}`,
    GREEN_URL: `http://127.0.0.1:${greenPort}`,
    ACTIVE_FILE: activeFile,
    EDGE_PORT: '0',
  });
  try {
    const edgePort = await edge.ready;
    const first = await fetch(`http://127.0.0.1:${edgePort}/version`);
    assert.deepEqual(await first.json(), { sha: 'blue-sha' });

    writeFileSync(activeFile, 'green\n');
    const held = await fetch(`http://127.0.0.1:${edgePort}/version`);
    assert.deepEqual(await held.json(), { sha: 'blue-sha' });

    await new Promise((resolve) => {
      green.server.listen(greenPort, '127.0.0.1', resolve);
    });
    const switched = await fetch(`http://127.0.0.1:${edgePort}/version`);
    assert.deepEqual(await switched.json(), { sha: 'green-sha' });
  } finally {
    edge.child.kill('SIGTERM');
    await new Promise((resolve) => blue.server.close(resolve));
    await new Promise((resolve) => green.server.close(resolve));
  }
});

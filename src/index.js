import { createHttpServer } from './http/server.js';
import { createHold } from './services/hold.js';
import { createMemoryStore } from './stores/memory.js';

export function createApp({ store, writeLog, version } = {}) {
  const selected = store ?? createMemoryStore();
  const hold = createHold(selected);
  const server = createHttpServer({
    hold,
    writeLog,
    version: version ?? process.env.GIT_SHA ?? 'dev',
  });
  return { server, store: selected };
}

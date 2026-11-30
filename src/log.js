import { requestContext } from './context.js';

export function log(level, message, fields = {}) {
  const ctx = requestContext.getStore() ?? {};
  const line = JSON.stringify({
    level,
    message,
    businessProcessId: ctx.businessProcessId ?? null,
    actor: ctx.actor ?? null,
    ...fields,
  });
  const write = ctx.writeLog ?? console.log;
  write(line);
}

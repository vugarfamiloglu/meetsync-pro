import { getDb } from './db.js';

export function log(level, source, message, meta) {
  try {
    getDb().prepare('INSERT INTO logs(level, source, message, meta) VALUES(?,?,?,?)')
      .run(level, source, message, meta ? JSON.stringify(meta) : null);
  } catch { /* logging must never throw into the request path */ }
}

export const logger = {
  debug: (s, m, me) => log('debug', s, m, me),
  info: (s, m, me) => log('info', s, m, me),
  warn: (s, m, me) => log('warn', s, m, me),
  error: (s, m, me) => log('error', s, m, me),
};

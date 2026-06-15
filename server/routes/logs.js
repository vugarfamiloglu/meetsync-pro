import { Router } from 'express';
import { getDb } from '../db.js';

export const logs = Router();

logs.get('/', (req, res) => {
  const db = getDb();
  const level = req.query.level;
  const rows = level && level !== 'all'
    ? db.prepare('SELECT * FROM logs WHERE level = ? ORDER BY created_at DESC, id DESC LIMIT 300').all(level)
    : db.prepare('SELECT * FROM logs ORDER BY created_at DESC, id DESC LIMIT 300').all();
  const counts = {};
  for (const lv of ['info', 'warn', 'error', 'debug']) counts[lv] = db.prepare('SELECT COUNT(*) n FROM logs WHERE level = ?').get(lv).n;
  res.json({ rows, counts });
});

import { Router } from 'express';
import { getDb } from '../db.js';
import { getProvider } from '../providers/index.js';
import { listMeetings } from '../serialize.js';
import { logger } from '../logger.js';

export const calendar = Router();

calendar.post('/connect', async (req, res) => {
  const { employee_id, provider = 'local' } = req.body;
  const db = getDb();
  const emp = db.prepare('SELECT * FROM employees WHERE id = ?').get(Number(employee_id));
  if (!emp) return res.status(404).json({ error: 'Employee not found' });
  try {
    await getProvider(provider).connect(emp);
    db.prepare('UPDATE employees SET calendar_provider = ?, calendar_connected = 1 WHERE id = ?').run(provider, emp.id);
    logger.info('calendar', `${emp.name} connected ${provider}`);
    res.json({ ok: true, provider, connected: true });
  } catch (e) {
    logger.warn('calendar', `Connect failed (${provider}): ${e.message}`);
    res.status(400).json({ error: e.message });
  }
});

calendar.post('/disconnect', (req, res) => {
  const db = getDb();
  db.prepare('UPDATE employees SET calendar_provider = "none", calendar_connected = 0 WHERE id = ?').run(Number(req.body.employee_id));
  res.json({ ok: true, connected: false });
});

calendar.post('/sync', async (req, res) => {
  const db = getDb();
  const emp = db.prepare('SELECT * FROM employees WHERE id = ?').get(Number(req.body.employee_id));
  if (!emp) return res.status(404).json({ error: 'Employee not found' });
  const from = new Date();
  const to = new Date(Date.now() + 14 * 86400000);
  try {
    const count = await getProvider(emp.calendar_provider).syncBusy(emp, from, to);
    logger.info('calendar', `Synced ${count} busy block(s) for ${emp.name} from ${emp.calendar_provider}`);
    res.json({ ok: true, synced: count, provider: emp.calendar_provider });
  } catch (e) {
    logger.warn('calendar', `Sync skipped for ${emp.name}: ${e.message}`);
    res.status(200).json({ ok: false, message: e.message, provider: emp.calendar_provider });
  }
});

// Manually add / remove a local busy block (availability).
calendar.post('/events', (req, res) => {
  const { employee_id, title, start_at, end_at } = req.body;
  if (!employee_id || !start_at || !end_at) return res.status(400).json({ error: 'employee_id, start_at, end_at required' });
  const info = getDb().prepare('INSERT INTO calendar_events(employee_id,title,start_at,end_at,source,busy) VALUES(?,?,?,?,?,1)')
    .run(Number(employee_id), title || 'Busy', start_at, end_at, 'local');
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

calendar.delete('/events/:id', (req, res) => {
  getDb().prepare('DELETE FROM calendar_events WHERE id = ?').run(Number(req.params.id));
  res.status(204).end();
});

// Everything happening in a week: meetings + external busy blocks.
calendar.get('/week', (req, res) => {
  const from = new Date(req.query.from || Date.now());
  from.setHours(0, 0, 0, 0);
  const to = new Date(from.getTime() + 7 * 86400000);
  const meetings = listMeetings({ from: from.toISOString(), to: to.toISOString() }).filter((m) => m.status !== 'cancelled');
  const events = getDb().prepare(`SELECT c.*, e.name AS employee_name, e.color FROM calendar_events c
    JOIN employees e ON e.id = c.employee_id WHERE c.start_at < ? AND c.end_at > ?`)
    .all(to.toISOString(), from.toISOString());
  res.json({ from: from.toISOString(), to: to.toISOString(), meetings, events });
});

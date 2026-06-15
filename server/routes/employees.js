import { Router } from 'express';
import { getDb } from '../db.js';
import { busyBlocks } from '../conflicts.js';
import { logger } from '../logger.js';

export const employees = Router();

employees.get('/', (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM employees ORDER BY name').all();
  for (const e of rows) {
    e.meeting_count = db.prepare(`SELECT COUNT(*) n FROM meeting_participants p JOIN meetings m ON m.id=p.meeting_id
                                  WHERE p.employee_id=? AND m.status='scheduled'`).get(e.id).n;
    const next = db.prepare(`SELECT m.title, m.start_at FROM meeting_participants p JOIN meetings m ON m.id=p.meeting_id
                             WHERE p.employee_id=? AND m.status='scheduled' AND m.start_at >= datetime('now')
                             ORDER BY m.start_at LIMIT 1`).get(e.id);
    e.next_meeting = next || null;
  }
  res.json(rows);
});

employees.post('/', (req, res) => {
  const b = req.body;
  if (!b.name || !b.email) return res.status(400).json({ error: 'name and email required' });
  try {
    const info = getDb().prepare(`INSERT INTO employees(name,email,phone,role,color,timezone,work_start,work_end)
      VALUES(@name,@email,@phone,@role,@color,@timezone,@work_start,@work_end)`).run({
      name: b.name, email: b.email, phone: b.phone || null, role: b.role || 'Member',
      color: b.color || '#2E6CE6', timezone: b.timezone || 'UTC',
      work_start: b.work_start || '09:00', work_end: b.work_end || '17:00',
    });
    logger.info('employees', `Added ${b.name}`);
    res.status(201).json(getDb().prepare('SELECT * FROM employees WHERE id = ?').get(info.lastInsertRowid));
  } catch (e) {
    res.status(400).json({ error: 'Email already exists' });
  }
});

employees.put('/:id', (req, res) => {
  const b = req.body;
  getDb().prepare(`UPDATE employees SET name=@name, phone=@phone, role=@role, work_start=@work_start, work_end=@work_end WHERE id=@id`)
    .run({ id: Number(req.params.id), name: b.name, phone: b.phone || null, role: b.role || 'Member',
           work_start: b.work_start || '09:00', work_end: b.work_end || '17:00' });
  res.json(getDb().prepare('SELECT * FROM employees WHERE id = ?').get(Number(req.params.id)));
});

employees.delete('/:id', (req, res) => {
  getDb().prepare('DELETE FROM employees WHERE id = ?').run(Number(req.params.id));
  res.status(204).end();
});

employees.get('/:id/busy', (req, res) => {
  const from = new Date(req.query.from || Date.now());
  const to = new Date(req.query.to || Date.now() + 7 * 86400000);
  const blocks = busyBlocks(Number(req.params.id), from, to).map((b) => ({
    title: b.title, source: b.source, start: b.start.toISOString(), end: b.end.toISOString(),
  }));
  res.json(blocks);
});

import { Router } from 'express';
import { getDb } from '../db.js';
import { detectConflicts } from '../conflicts.js';
import { meetingDetail } from '../serialize.js';

export const dashboard = Router();

dashboard.get('/', (req, res) => {
  const db = getDb();
  const now = new Date();
  const todayEnd = new Date(now); todayEnd.setHours(23, 59, 59, 999);
  const weekEnd = new Date(now.getTime() + 7 * 86400000);

  const one = (sql, ...p) => db.prepare(sql).get(...p).n;
  const upcoming = one(`SELECT COUNT(*) n FROM meetings WHERE status='scheduled' AND start_at >= ?`, now.toISOString());
  const today = one(`SELECT COUNT(*) n FROM meetings WHERE status='scheduled' AND start_at >= ? AND start_at <= ?`, now.toISOString(), todayEnd.toISOString());
  const thisWeek = one(`SELECT COUNT(*) n FROM meetings WHERE status='scheduled' AND start_at >= ? AND start_at <= ?`, now.toISOString(), weekEnd.toISOString());
  const minutes = db.prepare(`SELECT COALESCE(SUM(duration_min),0) v FROM meetings WHERE status='scheduled' AND start_at >= ?`).get(now.toISOString()).v;

  // Conflict scan over upcoming meetings.
  const future = db.prepare(`SELECT id, start_at, duration_min FROM meetings WHERE status='scheduled' AND start_at >= ? ORDER BY start_at`).all(now.toISOString());
  const conflictMeetings = [];
  for (const m of future) {
    const pids = db.prepare('SELECT employee_id FROM meeting_participants WHERE meeting_id = ?').all(m.id).map((r) => r.employee_id);
    const c = detectConflicts({ participantIds: pids, startISO: m.start_at, durationMin: m.duration_min, excludeMeetingId: m.id });
    if (c.length) conflictMeetings.push({ ...meetingDetail(m.id), conflicts: c });
  }

  // Meetings per day for the next 7 days (hover chart).
  const perDay = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i);
    const e = new Date(d.getTime() + 86400000);
    perDay.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      count: one(`SELECT COUNT(*) n FROM meetings WHERE status='scheduled' AND start_at >= ? AND start_at < ?`, d.toISOString(), e.toISOString()),
    });
  }

  const types = db.prepare(`SELECT meeting_type, COUNT(*) c FROM meetings WHERE status='scheduled' GROUP BY meeting_type`).all();

  res.json({
    kpis: {
      upcoming, today, this_week: thisWeek,
      hours: Math.round(minutes / 6) / 10,
      conflicts: conflictMeetings.length,
      employees: one('SELECT COUNT(*) n FROM employees'),
      connected: one('SELECT COUNT(*) n FROM employees WHERE calendar_connected = 1'),
    },
    per_day: perDay,
    types,
    conflicts: conflictMeetings.slice(0, 6),
    upcoming_list: db.prepare(`SELECT id FROM meetings WHERE status='scheduled' AND start_at >= ? ORDER BY start_at LIMIT 6`)
      .all(now.toISOString()).map((r) => meetingDetail(r.id)),
  });
});

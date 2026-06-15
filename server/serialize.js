import { getDb } from './db.js';

const addMin = (iso, min) => new Date(new Date(iso).getTime() + min * 60000).toISOString();

export function meetingDetail(id) {
  const db = getDb();
  const m = db.prepare(`
    SELECT m.*, e.name AS organizer_name, e.color AS organizer_color
    FROM meetings m LEFT JOIN employees e ON e.id = m.organizer_id WHERE m.id = ?
  `).get(id);
  if (!m) return null;
  m.end_at = addMin(m.start_at, m.duration_min);
  m.participants = db.prepare(`
    SELECT p.employee_id AS id, p.response, e.name, e.email, e.color
    FROM meeting_participants p JOIN employees e ON e.id = p.employee_id WHERE p.meeting_id = ?
  `).all(id);
  return m;
}

export function listMeetings({ status, q, from, to } = {}) {
  const db = getDb();
  const where = [];
  const params = {};
  if (status && status !== 'all') { where.push('m.status = @status'); params.status = status; }
  if (q) { where.push('(m.title LIKE @q OR m.description LIKE @q)'); params.q = `%${q}%`; }
  if (from) { where.push('m.start_at >= @from'); params.from = from; }
  if (to) { where.push('m.start_at <= @to'); params.to = to; }
  const rows = db.prepare(`
    SELECT m.*, e.name AS organizer_name, e.color AS organizer_color
    FROM meetings m LEFT JOIN employees e ON e.id = m.organizer_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY m.start_at DESC
  `).all(params);
  for (const m of rows) {
    m.end_at = addMin(m.start_at, m.duration_min);
    m.participants = db.prepare(`
      SELECT p.employee_id AS id, p.response, e.name, e.color
      FROM meeting_participants p JOIN employees e ON e.id = p.employee_id WHERE p.meeting_id = ?
    `).all(m.id);
  }
  return rows;
}

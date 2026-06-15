import { getDb } from './db.js';

const MS = { min: 60_000 };
const overlaps = (aS, aE, bS, bE) => aS < bE && aE > bS;

/** Busy intervals for an employee in [from,to): their meetings + synced calendar events. */
export function busyBlocks(employeeId, from, to) {
  const db = getDb();
  const blocks = [];

  // Fetch meetings starting before the window end and within ~a day before it,
  // then compute the end time and overlap in JS (SQLite datetime() can't parse
  // the millisecond/Z ISO format reliably).
  const lower = new Date(from.getTime() - 24 * 60 * MS.min).toISOString();
  const meetings = db.prepare(`
    SELECT m.id, m.title, m.start_at, m.duration_min
    FROM meetings m JOIN meeting_participants p ON p.meeting_id = m.id
    WHERE p.employee_id = ? AND m.status = 'scheduled' AND m.start_at < ? AND m.start_at >= ?
  `).all(employeeId, to.toISOString(), lower);
  for (const m of meetings) {
    const s = new Date(m.start_at);
    const e = new Date(s.getTime() + m.duration_min * MS.min);
    if (e > from) blocks.push({ start: s, end: e, title: m.title, source: 'meeting', meetingId: m.id });
  }

  const events = db.prepare(`
    SELECT title, start_at, end_at, source FROM calendar_events
    WHERE employee_id = ? AND busy = 1 AND start_at < ? AND end_at > ?
  `).all(employeeId, to.toISOString(), from.toISOString());
  for (const e of events) {
    blocks.push({ start: new Date(e.start_at), end: new Date(e.end_at), title: e.title, source: e.source });
  }

  return blocks.sort((a, b) => a.start - b.start);
}

/** Conflicts for a proposed meeting, per participant. */
export function detectConflicts({ participantIds, startISO, durationMin, excludeMeetingId = null }) {
  const start = new Date(startISO);
  const end = new Date(start.getTime() + durationMin * MS.min);
  const out = [];
  const db = getDb();

  for (const id of participantIds) {
    const emp = db.prepare('SELECT id, name FROM employees WHERE id = ?').get(id);
    if (!emp) continue;
    const blocks = busyBlocks(id, start, end).filter(
      (b) => !(b.source === 'meeting' && b.meetingId === excludeMeetingId) && overlaps(start, end, b.start, b.end)
    );
    if (blocks.length) {
      out.push({
        employeeId: emp.id, employeeName: emp.name,
        conflicts: blocks.map((b) => ({ title: b.title, source: b.source, start: b.start.toISOString(), end: b.end.toISOString() })),
      });
    }
  }
  return out;
}

const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

/** Find up to `limit` slots where every participant is free, within working hours. */
export function suggestSlots({ participantIds, durationMin, from = new Date(), days = 7, limit = 5, stepMin = 30 }) {
  const db = getDb();
  const emps = participantIds
    .map((id) => db.prepare('SELECT id, work_start, work_end FROM employees WHERE id = ?').get(id))
    .filter(Boolean);
  if (!emps.length) return [];

  // Common working window across participants (intersection).
  const winStart = Math.max(...emps.map((e) => toMin(e.work_start || '09:00')));
  const winEnd = Math.min(...emps.map((e) => toMin(e.work_end || '17:00')));
  if (winEnd - winStart < durationMin) return [];

  const slots = [];
  const day = new Date(from);
  day.setSeconds(0, 0);

  for (let d = 0; d < days && slots.length < limit; d++) {
    const cur = new Date(day);
    cur.setDate(day.getDate() + d);
    const dow = cur.getDay();
    if (dow === 0 || dow === 6) continue; // skip weekends

    for (let min = winStart; min + durationMin <= winEnd && slots.length < limit; min += stepMin) {
      const slotStart = new Date(cur);
      slotStart.setHours(0, min, 0, 0);
      const slotEnd = new Date(slotStart.getTime() + durationMin * MS.min);
      if (slotStart < from) continue;

      const free = emps.every((e) =>
        busyBlocks(e.id, slotStart, slotEnd).every((b) => !overlaps(slotStart, slotEnd, b.start, b.end))
      );
      if (free) slots.push({ start: slotStart.toISOString(), end: slotEnd.toISOString() });
    }
  }
  return slots;
}

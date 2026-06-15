import { Router } from 'express';
import { getDb } from '../db.js';
import { meetingDetail, listMeetings } from '../serialize.js';
import { detectConflicts, suggestSlots } from '../conflicts.js';
import { remindMeeting } from '../reminders.js';
import { logger } from '../logger.js';

export const meetings = Router();

meetings.get('/', (req, res) => {
  res.json(listMeetings(req.query));
});

meetings.get('/:id', (req, res) => {
  const m = meetingDetail(Number(req.params.id));
  if (!m) return res.status(404).json({ error: 'Meeting not found' });
  res.json(m);
});

// Conflict check + reschedule suggestions for a proposed slot.
meetings.post('/check', (req, res) => {
  const { participant_ids = [], start_at, duration_min = 30, exclude_meeting_id = null } = req.body;
  if (!start_at || !participant_ids.length) return res.status(400).json({ error: 'participant_ids and start_at required' });
  const conflicts = detectConflicts({ participantIds: participant_ids, startISO: start_at, durationMin: duration_min, excludeMeetingId: exclude_meeting_id });
  const suggestions = conflicts.length
    ? suggestSlots({ participantIds: participant_ids, durationMin: duration_min, from: new Date(start_at) })
    : [];
  res.json({ ok: conflicts.length === 0, conflicts, suggestions });
});

meetings.post('/', (req, res) => {
  const b = req.body;
  if (!b.title || !b.start_at) return res.status(400).json({ error: 'title and start_at required' });
  const db = getDb();
  const ids = new Set([...(b.participant_ids || []).map(Number)]);
  if (b.organizer_id) ids.add(Number(b.organizer_id));

  const info = db.prepare(`
    INSERT INTO meetings(title,description,organizer_id,start_at,duration_min,location,meeting_type,recording_link,status,notes)
    VALUES(@title,@description,@organizer_id,@start_at,@duration_min,@location,@meeting_type,@recording_link,'scheduled',@notes)
  `).run({
    title: b.title, description: b.description || null, organizer_id: b.organizer_id || null,
    start_at: b.start_at, duration_min: Number(b.duration_min) || 30, location: b.location || null,
    meeting_type: b.meeting_type || 'zoom', recording_link: b.recording_link || null, notes: b.notes || null,
  });
  const stmt = db.prepare('INSERT OR IGNORE INTO meeting_participants(meeting_id,employee_id,response) VALUES(?,?,?)');
  for (const id of ids) stmt.run(info.lastInsertRowid, id, id === Number(b.organizer_id) ? 'accepted' : 'pending');

  logger.info('meetings', `Scheduled "${b.title}"`, { id: info.lastInsertRowid, participants: ids.size });
  res.status(201).json(meetingDetail(Number(info.lastInsertRowid)));
});

meetings.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const b = req.body;
  const db = getDb();
  const cur = db.prepare('SELECT id FROM meetings WHERE id = ?').get(id);
  if (!cur) return res.status(404).json({ error: 'Not found' });

  db.prepare(`UPDATE meetings SET title=@title, description=@description, start_at=@start_at, duration_min=@duration_min,
              location=@location, meeting_type=@meeting_type, recording_link=@recording_link WHERE id=@id`).run({
    id, title: b.title, description: b.description || null, start_at: b.start_at,
    duration_min: Number(b.duration_min) || 30, location: b.location || null,
    meeting_type: b.meeting_type || 'zoom', recording_link: b.recording_link || null,
  });
  if (Array.isArray(b.participant_ids)) {
    db.prepare('DELETE FROM meeting_participants WHERE meeting_id = ?').run(id);
    const stmt = db.prepare('INSERT OR IGNORE INTO meeting_participants(meeting_id,employee_id,response) VALUES(?,?,?)');
    const ids = new Set(b.participant_ids.map(Number));
    if (b.organizer_id) ids.add(Number(b.organizer_id));
    for (const pid of ids) stmt.run(id, pid, 'pending');
  }
  logger.info('meetings', `Updated meeting #${id}`);
  res.json(meetingDetail(id));
});

meetings.post('/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const status = req.body.status;
  if (!['scheduled', 'completed', 'cancelled'].includes(status)) return res.status(400).json({ error: 'bad status' });
  getDb().prepare('UPDATE meetings SET status = ? WHERE id = ?').run(status, id);
  logger.info('meetings', `Meeting #${id} → ${status}`);
  res.json(meetingDetail(id));
});

meetings.put('/:id/notes', (req, res) => {
  const id = Number(req.params.id);
  getDb().prepare('UPDATE meetings SET notes = ? WHERE id = ?').run(req.body.notes || '', id);
  res.json(meetingDetail(id));
});

meetings.post('/:id/participants/:eid/respond', (req, res) => {
  const { id, eid } = req.params;
  const r = req.body.response;
  if (!['accepted', 'declined', 'pending'].includes(r)) return res.status(400).json({ error: 'bad response' });
  getDb().prepare('UPDATE meeting_participants SET response = ? WHERE meeting_id = ? AND employee_id = ?').run(r, Number(id), Number(eid));
  res.json(meetingDetail(Number(id)));
});

meetings.post('/:id/remind', async (req, res) => {
  const result = await remindMeeting(Number(req.params.id), req.body || {});
  res.json(result);
});

meetings.delete('/:id', (req, res) => {
  getDb().prepare('DELETE FROM meetings WHERE id = ?').run(Number(req.params.id));
  logger.info('meetings', `Deleted meeting #${req.params.id}`);
  res.status(204).end();
});

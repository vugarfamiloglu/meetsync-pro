import 'dotenv/config';
import { getDb } from './db.js';
import { meetingDetail } from './serialize.js';
import { sendEmail, sendSms } from './notify.js';
import { logger } from './logger.js';

const fmt = (iso) => new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

/** Send email + SMS reminders for one meeting to all its participants. */
export async function remindMeeting(meetingId, { email = true, sms = true } = {}) {
  const m = meetingDetail(meetingId);
  if (!m) return { sent: 0 };
  const db = getDb();
  let sent = 0;

  for (const p of m.participants) {
    const emp = db.prepare('SELECT email, phone FROM employees WHERE id = ?').get(p.id);
    const body = `Reminder: "${m.title}" starts ${fmt(m.start_at)} (${m.duration_min} min).` +
      `${m.meeting_type ? ' Via ' + m.meeting_type + '.' : ''}${m.recording_link ? ' Link: ' + m.recording_link : ''}`;
    if (email && emp?.email) { await sendEmail(emp.email, `Reminder: ${m.title}`, body); db.prepare('INSERT INTO reminders(meeting_id,channel,recipient,sent_at) VALUES(?,?,?,datetime("now"))').run(m.id, 'email', emp.email); sent++; }
    if (sms && emp?.phone) { await sendSms(emp.phone, body); db.prepare('INSERT INTO reminders(meeting_id,channel,recipient,sent_at) VALUES(?,?,?,datetime("now"))').run(m.id, 'sms', emp.phone); sent++; }
  }
  logger.info('reminders', `Sent ${sent} reminder(s) for "${m.title}"`, { meeting: m.id });
  return { sent };
}

/** Remind every meeting starting within the next `minutes` window. */
export async function runDueReminders(minutes = 30) {
  const db = getDb();
  const now = new Date();
  const horizon = new Date(now.getTime() + minutes * 60000);
  const due = db.prepare(`SELECT id FROM meetings WHERE status='scheduled' AND start_at >= ? AND start_at <= ?`)
    .all(now.toISOString(), horizon.toISOString());
  let total = 0;
  for (const { id } of due) total += (await remindMeeting(id)).sent;
  logger.info('reminders', `Reminder run: ${due.length} meeting(s), ${total} message(s)`, { window: minutes });
  return { meetings: due.length, sent: total };
}

// CLI: `npm run remind`
if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  const mins = Number(process.argv[2]) || 60;
  runDueReminders(mins).then((r) => { console.log('Reminders:', r); process.exit(0); });
}

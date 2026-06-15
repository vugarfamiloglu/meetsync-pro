// Google Calendar provider. Pulls free/busy via the Calendar API. Requires the
// `googleapis` package and an OAuth token for the employee; without them this
// provider reports that it is not configured (the app falls back to local).
import { getDb } from '../db.js';

function tokenFor(employee) {
  // In production each employee stores their own OAuth refresh token. For this
  // build we read a service/demo token from the environment if present.
  return process.env.GOOGLE_OAUTH_TOKEN || null;
}

export const google = {
  name: 'google',

  async connect(employee) {
    if (!process.env.GOOGLE_CLIENT_ID) throw new Error('Google Calendar not configured (set GOOGLE_CLIENT_ID / OAuth token).');
    return { connected: true };
  },

  async disconnect() { return { connected: false }; },

  async syncBusy(employee, from, to) {
    let googleapis;
    try { ({ google: googleapis } = await import('googleapis')); }
    catch { throw new Error('googleapis is not installed — run `npm install googleapis` to enable Google sync.'); }

    const token = tokenFor(employee);
    if (!token) throw new Error('No Google OAuth token for this employee.');

    const auth = new googleapis.auth.OAuth2();
    auth.setCredentials({ access_token: token });
    const cal = googleapis.calendar({ version: 'v3', auth });

    const res = await cal.freebusy.query({
      requestBody: { timeMin: from.toISOString(), timeMax: to.toISOString(), items: [{ id: employee.email }] },
    });
    const busy = res.data.calendars?.[employee.email]?.busy || [];
    return upsertBusy(employee.id, busy, 'google');
  },
};

export function upsertBusy(employeeId, busy, source) {
  const db = getDb();
  db.prepare('DELETE FROM calendar_events WHERE employee_id = ? AND source = ?').run(employeeId, source);
  const stmt = db.prepare('INSERT INTO calendar_events(employee_id,title,start_at,end_at,source,busy) VALUES(?,?,?,?,?,1)');
  for (const b of busy) stmt.run(employeeId, 'Busy', b.start, b.end, source);
  return busy.length;
}

import 'dotenv/config';
import { getDb, SCHEMA } from './db.js';
import { logger } from './logger.js';

const db = getDb();

function reset() {
  for (const t of ['reminders', 'meeting_participants', 'calendar_events', 'meetings', 'employees', 'logs']) {
    db.exec(`DROP TABLE IF EXISTS ${t}`);
  }
  db.exec(SCHEMA);
}

const at = (dayOffset, h, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function run() {
  reset();

  const people = [
    ['Aysel Mammadova', 'aysel@meetsync.test', 'Product Lead', '#2E6CE6', 'google'],
    ['Rashad Aliyev', 'rashad@meetsync.test', 'Engineering Manager', '#F2785C', 'outlook'],
    ['Leyla Huseynova', 'leyla@meetsync.test', 'Designer', '#16A394', 'google'],
    ['Tural Gasimov', 'tural@meetsync.test', 'Backend Engineer', '#8B5CF6', 'none'],
    ['Nigar Safarova', 'nigar@meetsync.test', 'QA Lead', '#E6960C', 'local'],
    ['Kamran Verdiyev', 'kamran@meetsync.test', 'DevOps', '#0EA5E9', 'outlook'],
    ['Sabina Karimova', 'sabina@meetsync.test', 'Marketing', '#EC4899', 'none'],
    ['Elvin Babayev', 'elvin@meetsync.test', 'Sales', '#10B981', 'google'],
  ];
  const empIds = people.map(([name, email, role, color, prov], i) => {
    const info = db.prepare(`INSERT INTO employees(name,email,phone,role,color,work_start,work_end,calendar_provider,calendar_connected)
      VALUES(?,?,?,?,?,?,?,?,?)`).run(
      name, email, `+99450${1000000 + i * 111111}`, role, color,
      pick(['08:30', '09:00', '09:30']), pick(['17:00', '17:30', '18:00']),
      prov, prov === 'none' ? 0 : 1);
    return Number(info.lastInsertRowid);
  });

  // External busy blocks (simulated synced calendar) for connected employees.
  const evStmt = db.prepare('INSERT INTO calendar_events(employee_id,title,start_at,end_at,source,busy) VALUES(?,?,?,?,?,1)');
  for (const id of empIds) {
    const emp = db.prepare('SELECT calendar_provider, calendar_connected FROM employees WHERE id=?').get(id);
    if (!emp.calendar_connected) continue;
    for (let k = 0; k < 3; k++) {
      const day = Math.floor(Math.random() * 6);
      const h = 9 + Math.floor(Math.random() * 7);
      evStmt.run(id, pick(['Focus time', '1:1', 'Standup', 'Client call', 'Lunch']),
        at(day, h), at(day, h + 1), emp.calendar_provider);
    }
  }

  const titles = ['Sprint Planning', 'Design Review', 'Quarterly Roadmap', 'Client Onboarding',
    'Architecture Sync', 'Marketing Standup', 'Hiring Panel', 'Retrospective', 'Budget Review',
    'Product Demo', 'Security Review', 'All-Hands', '1:1 Check-in', 'Release Go/No-Go', 'Vendor Call'];
  const types = ['zoom', 'teams', 'google_meet', 'in_person'];
  const links = { zoom: 'https://zoom.us/j/', teams: 'https://teams.microsoft.com/l/', google_meet: 'https://meet.google.com/', in_person: null };

  const noteTemplate = `## Agenda\n- \n\n## Decisions\n- \n\n## Action items\n- [ ] \n\n## Attendees\n`;

  const mStmt = db.prepare(`INSERT INTO meetings(title,description,organizer_id,start_at,duration_min,location,meeting_type,recording_link,status,notes)
    VALUES(?,?,?,?,?,?,?,?,?,?)`);
  const pStmt = db.prepare('INSERT OR IGNORE INTO meeting_participants(meeting_id,employee_id,response) VALUES(?,?,?)');

  for (let i = 0; i < 18; i++) {
    const dayOffset = Math.floor(Math.random() * 14) - 4; // -4..+10
    const h = 9 + Math.floor(Math.random() * 7);
    const dur = pick([30, 30, 45, 60]);
    const type = pick(types);
    const organizer = pick(empIds);
    const status = dayOffset < 0 ? 'completed' : 'scheduled';
    const info = mStmt.run(
      titles[i % titles.length] + (i >= titles.length ? ' #2' : ''),
      'Discussion and alignment for the team.',
      organizer, at(dayOffset, h), dur,
      type === 'in_person' ? pick(['Room A', 'Room B', 'HQ 3rd floor']) : null,
      type, links[type] ? links[type] + Math.random().toString(36).slice(2, 8) : null,
      status, status === 'completed' ? noteTemplate + '- Notes captured.' : null);
    const mid = Number(info.lastInsertRowid);

    const participants = new Set([organizer]);
    const n = 1 + Math.floor(Math.random() * 4);
    while (participants.size < n + 1) participants.add(pick(empIds));
    for (const pid of participants) pStmt.run(mid, pid, pid === organizer ? 'accepted' : pick(['accepted', 'accepted', 'pending', 'declined']));
  }

  // Deliberate overlap: two future meetings sharing a participant at the same time (conflict demo).
  const a = mStmt.run('Overlapping: Finance Sync', 'Intentional clash for the conflict detector.',
    empIds[0], at(1, 11), 60, null, 'zoom', 'https://zoom.us/j/clash1', 'scheduled', null);
  const b = mStmt.run('Overlapping: Design Crit', 'Intentional clash for the conflict detector.',
    empIds[1], at(1, 11, 30), 45, null, 'teams', 'https://teams.microsoft.com/l/clash2', 'scheduled', null);
  for (const pid of [empIds[0], empIds[2]]) pStmt.run(Number(a.lastInsertRowid), pid, 'accepted');
  for (const pid of [empIds[1], empIds[2]]) pStmt.run(Number(b.lastInsertRowid), pid, 'accepted'); // empIds[2] in both → conflict

  logger.info('system', 'Database seeded with demo meetings and calendars');
  console.log(`Seeded ${empIds.length} employees and ${db.prepare('SELECT COUNT(*) n FROM meetings').get().n} meetings.`);
}

run();
process.exit(0);

// Notification backends. Email + SMS reminders. Default "file" backend writes to
// data/outbox so reminders work with zero config; set MAIL_BACKEND=console or
// configure Twilio (TWILIO_*) to deliver SMS for real.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTBOX = path.join(__dirname, '..', 'data', 'outbox');

function writeFile(kind, to, subject, body) {
  fs.mkdirSync(OUTBOX, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  fs.writeFileSync(path.join(OUTBOX, `${stamp}_${kind}_${to.replace(/[^\w]/g, '_')}.txt`),
    `[${kind.toUpperCase()}]\nTo: ${to}\n${subject ? 'Subject: ' + subject + '\n' : ''}\n${body}\n`);
}

export async function sendEmail(to, subject, body) {
  const backend = process.env.MAIL_BACKEND || 'file';
  if (backend === 'console') { console.log(`\n[EMAIL] to ${to} — ${subject}\n${body}\n`); return; }
  writeFile('email', to, subject, body);
}

export async function sendSms(to, body) {
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM) {
    try {
      const twilio = (await import('twilio')).default;
      const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      await client.messages.create({ from: process.env.TWILIO_FROM, to, body });
      return;
    } catch (e) {
      // fall through to file backend if twilio isn't installed/configured
    }
  }
  if ((process.env.MAIL_BACKEND || 'file') === 'console') { console.log(`\n[SMS] to ${to}: ${body}\n`); return; }
  writeFile('sms', to, '', body);
}

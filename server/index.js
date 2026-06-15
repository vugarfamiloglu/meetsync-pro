import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { getDb } from './db.js';
import { dashboard } from './routes/dashboard.js';
import { meetings } from './routes/meetings.js';
import { employees } from './routes/employees.js';
import { calendar } from './routes/calendar.js';
import { logs } from './routes/logs.js';
import { PROVIDER_NAMES } from './providers/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '1mb' }));

getDb(); // initialise schema

app.get('/api/health', (req, res) => res.json({ ok: true, providers: PROVIDER_NAMES }));
app.use('/api/dashboard', dashboard);
app.use('/api/meetings', meetings);
app.use('/api/employees', employees);
app.use('/api/calendar', calendar);
app.use('/api/logs', logs);

// Serve the built React SPA.
const dist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(dist));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'Not found' });
  res.sendFile(path.join(dist, 'index.html'));
});

const PORT = process.env.PORT || 5566;
app.listen(PORT, () => console.log(`MeetSync Pro running on http://localhost:${PORT}`));

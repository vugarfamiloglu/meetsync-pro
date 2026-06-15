# MeetSync Pro

**Meeting Scheduler with Calendar Integration** — schedule office meetings, sync each person's calendar, **detect conflicts in real time**, get **auto-reschedule suggestions**, and send **email + SMS reminders**. A **React** single-page app on a **Node.js / Express** API.

> Stack: **Node.js · Express · React (Vite) · Google Calendar API · Outlook (Graph) API · Twilio (SMS)** · better-sqlite3

---

## Highlights

| Area | What you get |
| --- | --- |
| **Scheduling** | Create meetings with a topic, description, organizer, participants, date/time, duration, type (Zoom / Teams / Google Meet / in-person) and a recording link. |
| **Conflict detection** | As you pick a slot, the scheduler **checks every participant** against their meetings *and* synced calendar busy-time and flags overlaps instantly. |
| **Auto reschedule** | When there's a clash it computes the **next free slots** common to all participants (within their working hours) and lets you apply one in a click. |
| **Calendar sync** | Connect each employee to **Google Calendar** or **Outlook**; busy blocks are pulled in and feed the conflict detector. A local provider works with zero setup. |
| **Reminders** | Email **and SMS** (Twilio) reminders per meeting, plus a `remind` command that fires for everything starting soon. |
| **Calendar view** | A week grid of all meetings, colour-coded by organizer; click to open. |
| **Team & availability** | Per-person working hours, calendar status, meeting load and one-click sync. |
| **Meeting history** | A searchable, filterable, **resizeable-column** table with status, recording links and a **post-meeting note template**. |
| **Dashboard** | KPIs, a **hover-to-reveal** meetings-per-day chart, and a live conflict list. |
| **Polish** | **Collapsible (off-canvas) sidebar**, **dark / light theme switcher**, an in-app **system log monitor**, and a detailed README. |

---

## Getting started

```bash
npm install                 # server deps
npm run build               # installs + builds the React client into client/dist
npm run seed                # demo data (8 people, ~20 meetings, calendars, a deliberate clash)
npm start                   # http://localhost:5566
```

Or `npm run setup` to do install + build + seed in one step. For client hot-reload during development run `npm run dev` (server, port 5566) and `cd client && npm run dev` (Vite, proxies `/api`).

### Scripts

| Command | Description |
| --- | --- |
| `npm start` / `npm run dev` | Run the API + SPA (port 5566) |
| `npm run build` | Build the React client |
| `npm run seed` | Reset and seed the database |
| `npm run remind [minutes]` | Send reminders for meetings starting within the window |

### Enabling the real integrations

Everything works locally without accounts. To go live, set the relevant values in `.env`:

- **Google Calendar** — `npm install googleapis`, set `GOOGLE_CLIENT_ID` + an OAuth token; connect an employee with provider *Google* and hit **Sync**.
- **Outlook / Microsoft 365** — `npm install @microsoft/microsoft-graph-client`, set `MS_CLIENT_ID` + a Graph token.
- **Twilio SMS** — `npm install twilio`, set `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM`; SMS reminders then send for real (otherwise they fall back to `data/outbox`).

---

## Architecture

```
MeetSync Pro/
├── server/                 # Express API (Node, ESM)
│   ├── index.js            # app + static SPA + route mounting
│   ├── db.js               # better-sqlite3 schema (WAL)
│   ├── conflicts.js        # overlap detection + free-slot suggestion engine
│   ├── providers/          # calendar abstraction: local · google · outlook
│   ├── notify.js           # email + Twilio SMS backends
│   ├── reminders.js        # reminder logic + CLI
│   ├── serialize.js · logger.js · seed.js
│   └── routes/             # dashboard, meetings, employees, calendar, logs
└── client/                 # React SPA (Vite)
    └── src/
        ├── App.jsx         # shell: collapsible sidebar + topbar + router
        ├── theme.jsx       # theme + toast + confirm + modal context
        ├── components/     # MeetingModal (conflict-aware), ResizableTable, BarChart…
        └── views/          # Dashboard, Calendar, Meetings, Team, Logs
```

The **conflict engine** (`server/conflicts.js`) is the heart: `detectConflicts()` flags overlaps against meetings + synced calendar events, and `suggestSlots()` finds common free time. The **provider layer** means switching an employee from `local` to `google`/`outlook` changes nothing else.

## License

Apache License 2.0.

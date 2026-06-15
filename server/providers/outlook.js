// Outlook / Microsoft 365 provider. Pulls free/busy via Microsoft Graph
// (getSchedule). Requires @microsoft/microsoft-graph-client + a Graph token.
import { upsertBusy } from './google.js';

export const outlook = {
  name: 'outlook',

  async connect() {
    if (!process.env.MS_CLIENT_ID) throw new Error('Outlook not configured (set MS_CLIENT_ID and a Graph token).');
    return { connected: true };
  },

  async disconnect() { return { connected: false }; },

  async syncBusy(employee, from, to) {
    let Client;
    try { ({ Client } = await import('@microsoft/microsoft-graph-client')); }
    catch { throw new Error('@microsoft/microsoft-graph-client is not installed — run `npm install @microsoft/microsoft-graph-client` to enable Outlook sync.'); }

    const token = process.env.MS_GRAPH_TOKEN;
    if (!token) throw new Error('No Microsoft Graph token for this employee.');

    const client = Client.init({ authProvider: (done) => done(null, token) });
    const res = await client.api('/me/calendar/getSchedule').post({
      schedules: [employee.email],
      startTime: { dateTime: from.toISOString(), timeZone: 'UTC' },
      endTime: { dateTime: to.toISOString(), timeZone: 'UTC' },
      availabilityViewInterval: 30,
    });

    const items = res.value?.[0]?.scheduleItems || [];
    const busy = items.map((i) => ({ start: i.start.dateTime, end: i.end.dateTime }));
    return upsertBusy(employee.id, busy, 'outlook');
  },
};

import { useEffect, useState, useCallback } from 'react';
import { api } from '../api.js';
import { useUi } from '../theme.jsx';
import { Icon } from '../icons.jsx';
import { initials, fmtWhen } from '../format.js';

const PROVIDERS = { none: 'Not connected', local: 'Local', google: 'Google Calendar', outlook: 'Outlook' };

export default function Team() {
  const ui = useUi();
  const [emps, setEmps] = useState([]);
  const [picks, setPicks] = useState({});
  const [form, setForm] = useState({ name: '', email: '', role: '', work_start: '09:00', work_end: '17:00' });

  const load = useCallback(() => api.get('/employees').then(setEmps), []);
  useEffect(() => { load(); }, [load]);

  async function connect(e) {
    const provider = picks[e.id] || 'local';
    try {
      await api.post('/calendar/connect', { employee_id: e.id, provider });
      ui.toast('success', 'Calendar connected', `${e.name} · ${PROVIDERS[provider]}`);
      load();
    } catch (err) { ui.toast('error', 'Connect failed', err.message); }
  }
  async function sync(e) {
    const r = await api.post('/calendar/sync', { employee_id: e.id });
    if (r.ok) ui.toast('success', 'Synced', `${r.synced} busy block(s) from ${r.provider}`);
    else ui.toast('warn', 'Sync skipped', r.message);
  }
  async function disconnect(e) {
    await api.post('/calendar/disconnect', { employee_id: e.id });
    ui.toast('info', 'Disconnected', e.name);
    load();
  }
  async function addEmployee() {
    if (!form.name.trim() || !form.email.trim()) return ui.toast('warn', 'Name and email required');
    try {
      await api.post('/employees', form);
      ui.toast('success', 'Member added', form.name);
      setForm({ name: '', email: '', role: '', work_start: '09:00', work_end: '17:00' });
      load();
    } catch (e) { ui.toast('error', 'Could not add', e.message); }
  }

  return (
    <div className="stack">
      <div className="page-head"><div><h1>Team &amp; Availability</h1><p>Connect calendars to sync busy time and sharpen conflict detection.</p></div></div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 16 }}>
        {emps.map((e) => (
          <div className="card pad" key={e.id}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span className="avatar" style={{ width: 44, height: 44, fontSize: 15, background: e.color }}>{initials(e.name)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{e.name}</div>
                <div className="muted" style={{ fontSize: 12 }}>{e.role} · {e.work_start}–{e.work_end}</div>
              </div>
              <span className={'pill ' + (e.calendar_connected ? 'pill-ok' : 'pill-pending')}>
                <span className="dot" style={{ background: e.calendar_connected ? 'var(--teal)' : 'var(--amber)' }} />{PROVIDERS[e.calendar_provider]}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 14, margin: '14px 0', fontSize: 12.5 }}>
              <span className="muted">Meetings: <b style={{ color: 'var(--ink)' }}>{e.meeting_count}</b></span>
              {e.next_meeting && <span className="muted">Next: <b style={{ color: 'var(--ink)' }}>{fmtWhen(e.next_meeting.start_at)}</b></span>}
            </div>

            {e.calendar_connected ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-sm" onClick={() => sync(e)}><Icon name="sync" size={14} /> Sync now</button>
                <button className="btn btn-sm btn-ghost" onClick={() => disconnect(e)}>Disconnect</button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <select className="select" style={{ height: 32, fontSize: 12, width: 'auto', flex: 1 }}
                  value={picks[e.id] || 'local'} onChange={(ev) => setPicks((p) => ({ ...p, [e.id]: ev.target.value }))}>
                  <option value="local">Local</option><option value="google">Google Calendar</option><option value="outlook">Outlook</option>
                </select>
                <button className="btn btn-sm btn-primary" onClick={() => connect(e)}>Connect</button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="card pad">
        <div className="section-title" style={{ marginBottom: 12 }}>Add team member</div>
        <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: 140 }}><label className="field-label">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div style={{ flex: 1, minWidth: 160 }}><label className="field-label">Email</label><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div style={{ width: 130 }}><label className="field-label">Role</label><input className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} /></div>
          <div style={{ width: 90 }}><label className="field-label">Start</label><input className="input" type="time" value={form.work_start} onChange={(e) => setForm({ ...form, work_start: e.target.value })} /></div>
          <div style={{ width: 90 }}><label className="field-label">End</label><input className="input" type="time" value={form.work_end} onChange={(e) => setForm({ ...form, work_end: e.target.value })} /></div>
          <button className="btn btn-primary" onClick={addEmployee}><Icon name="plus" size={15} /> Add</button>
        </div>
      </div>
    </div>
  );
}

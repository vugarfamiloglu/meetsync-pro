import { useEffect, useState, useCallback } from 'react';
import { api } from '../api.js';
import { useUi } from '../theme.jsx';
import { Icon } from '../icons.jsx';
import BarChart from '../components/BarChart.jsx';
import { fmtWhen, fmtDuration, initials, TYPE_LABEL } from '../format.js';

export default function Dashboard() {
  const ui = useUi();
  const [d, setD] = useState(null);
  const load = useCallback(() => api.get('/dashboard').then(setD), []);
  useEffect(() => { load(); }, [load]);

  if (!d) return <div className="empty">Loading…</div>;
  const k = d.kpis;
  const cards = [
    ['Upcoming', k.upcoming, 'calendar', 'var(--primary)'],
    ['Today', k.today, 'clock', 'var(--coral)'],
    ['This week', k.this_week, 'meetings', 'var(--teal)'],
    ['Conflicts', k.conflicts, 'alert', k.conflicts ? 'var(--coral)' : 'var(--teal)'],
    ['Hours scheduled', k.hours, 'clock', 'var(--amber)'],
    ['Calendars synced', `${k.connected}/${k.employees}`, 'sync', 'var(--primary)'],
  ];

  async function remind(id, title) {
    const r = await api.post(`/meetings/${id}/remind`, { email: true, sms: true });
    ui.toast('success', 'Reminders sent', `${r.sent} message(s) for "${title}"`);
  }
  const openEdit = (m) => ui.openMeeting({ meeting: m, onSaved: load });

  return (
    <div className="stack">
      <div className="page-head">
        <div><h1>Dashboard</h1><p>Schedule, conflicts and the week ahead.</p></div>
        <button className="btn btn-primary" onClick={() => ui.openMeeting({ onSaved: load })}><Icon name="plus" size={16} /> Schedule meeting</button>
      </div>

      <div className="kpis">
        {cards.map(([label, val, ic, tone]) => (
          <div className="card kpi" key={label}>
            <span className="kpi-ic" style={{ background: `color-mix(in srgb, ${tone} 14%, transparent)`, color: tone }}><Icon name={ic} size={18} /></span>
            <div><div className="kpi-val num">{val}</div><div className="kpi-label">{label}</div></div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card pad">
          <div className="section-title" style={{ marginBottom: 6 }}>Meetings this week</div>
          <p className="muted" style={{ fontSize: 12, margin: '0 0 6px' }}>Hover a bar for the count.</p>
          <BarChart data={d.per_day.map((x) => ({ label: x.label, value: x.count }))} suffix=" meeting(s)" />
        </div>

        <div className="card pad">
          <div className="section-title" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon name="alert" size={16} /> Scheduling conflicts {d.conflicts.length > 0 && <span className="pill pill-conflict">{d.conflicts.length}</span>}
          </div>
          {d.conflicts.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>No conflicts — everyone's calendar is clear. 🎉</div> :
            d.conflicts.map((m) => (
              <div className="list-row" key={m.id}>
                <span className="dot" style={{ background: 'var(--coral)' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{m.title}</div>
                  <div className="muted" style={{ fontSize: 11 }}>{fmtWhen(m.start_at)} · {m.conflicts.map((c) => c.employeeName).join(', ')}</div>
                </div>
                <button className="btn btn-sm" onClick={() => openEdit(m)}>Reschedule</button>
              </div>
            ))}
        </div>
      </div>

      <div className="card pad">
        <div className="section-title" style={{ marginBottom: 12 }}>Upcoming meetings</div>
        {d.upcoming_list.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>Nothing scheduled.</div> :
          d.upcoming_list.map((m) => (
            <div className="list-row" key={m.id}>
              <span className="avatar" style={{ width: 34, height: 34, fontSize: 12, background: m.organizer_color || 'var(--primary)' }}>{initials(m.organizer_name)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>{m.title}</div>
                <div className="muted" style={{ fontSize: 11.5 }}>{fmtWhen(m.start_at)} · {fmtDuration(m.duration_min)} · {TYPE_LABEL[m.meeting_type]}</div>
              </div>
              <div style={{ display: 'flex', marginRight: 8 }}>
                {m.participants.slice(0, 4).map((p, i) => (
                  <span key={p.id} className="avatar" title={p.name} style={{ width: 26, height: 26, fontSize: 10, background: p.color, marginLeft: i ? -8 : 0, border: '2px solid var(--paper)' }}>{initials(p.name)}</span>
                ))}
              </div>
              <button className="icon-btn" title="Send reminders" onClick={() => remind(m.id, m.title)} style={{ width: 32, height: 32 }}><Icon name="mail" size={15} /></button>
              <button className="btn btn-sm" onClick={() => openEdit(m)}>Open</button>
            </div>
          ))}
      </div>
    </div>
  );
}

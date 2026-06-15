import { useEffect, useState, useCallback } from 'react';
import { api } from '../api.js';
import { useUi } from '../theme.jsx';
import { Icon } from '../icons.jsx';
import ResizableTable from '../components/ResizableTable.jsx';
import { fmtWhen, fmtDuration, initials, TYPE_LABEL } from '../format.js';

export default function Meetings() {
  const ui = useUi();
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');

  const load = useCallback(() => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (status !== 'all') p.set('status', status);
    api.get('/meetings?' + p.toString()).then(setRows);
  }, [q, status]);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);

  const openEdit = (m) => ui.openMeeting({ meeting: m, onSaved: load });

  const columns = [
    { key: 'title', header: 'Topic', width: 240, render: (m) => (
      <div>
        <div style={{ fontWeight: 600 }}>{m.title}</div>
        {m.recording_link && <a href={m.recording_link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} style={{ fontSize: 11, color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: 3 }}><Icon name="link" size={11} /> link</a>}
      </div>
    ) },
    { key: 'when', header: 'When', width: 170, render: (m) => <span className="num">{fmtWhen(m.start_at)}</span> },
    { key: 'dur', header: 'Duration', width: 90, render: (m) => fmtDuration(m.duration_min) },
    { key: 'type', header: 'Type', width: 110, render: (m) => <span className="pill" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>{TYPE_LABEL[m.meeting_type]}</span> },
    { key: 'org', header: 'Organizer', width: 150, render: (m) => (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
        <span className="avatar" style={{ width: 24, height: 24, fontSize: 10, background: m.organizer_color || 'var(--primary)' }}>{initials(m.organizer_name)}</span>{m.organizer_name || '—'}
      </span>
    ) },
    { key: 'people', header: 'Participants', width: 120, render: (m) => (
      <div style={{ display: 'flex' }}>{m.participants.slice(0, 5).map((p, i) => (
        <span key={p.id} className="avatar" title={p.name} style={{ width: 24, height: 24, fontSize: 9, background: p.color, marginLeft: i ? -7 : 0, border: '2px solid var(--paper)' }}>{initials(p.name)}</span>
      ))}</div>
    ) },
    { key: 'status', header: 'Status', width: 110, render: (m) => <span className={'pill pill-' + m.status}>{m.status}</span> },
  ];

  return (
    <div className="stack">
      <div className="page-head">
        <div><h1>Meetings</h1><p>{rows.length} meeting(s) · drag column edges to resize · click a row to open.</p></div>
        <button className="btn btn-primary" onClick={() => ui.openMeeting({ onSaved: load })}><Icon name="plus" size={16} /> Schedule</button>
      </div>

      <div className="card pad" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--faint)' }}><Icon name="search" size={16} /></span>
          <input className="input" style={{ paddingLeft: 36 }} placeholder="Search meetings…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="select" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option><option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option><option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="card">
        <ResizableTable columns={columns} rows={rows} rowKey={(m) => m.id} storageKey="meetings" onRowClick={openEdit} />
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { format, parseISO } from 'date-fns';

const TONE = { info: 'var(--primary)', warn: 'var(--amber)', error: 'var(--danger)', debug: 'var(--muted)' };

export default function Logs() {
  const [data, setData] = useState({ rows: [], counts: {} });
  const [level, setLevel] = useState('all');
  useEffect(() => { api.get('/logs?level=' + level).then(setData); }, [level]);

  return (
    <div className="stack">
      <div className="page-head"><div><h1>System Log</h1><p>Application events — scheduling, reminders, calendar sync and errors.</p></div></div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {['all', 'info', 'warn', 'error', 'debug'].map((lv) => (
          <button key={lv} className={'btn btn-sm' + (level === lv ? ' btn-primary' : '')} onClick={() => setLevel(lv)}>
            {lv}{lv !== 'all' && data.counts[lv] != null ? ` ${data.counts[lv]}` : ''}
          </button>
        ))}
      </div>

      <div className="card pad" style={{ fontFamily: 'var(--fm)', fontSize: 12, maxHeight: '70vh', overflowY: 'auto' }}>
        {data.rows.length === 0 ? <div className="empty">No events logged.</div> : data.rows.map((r) => (
          <div key={r.id} style={{ display: 'flex', gap: 12, padding: '5px 0', borderBottom: '1px solid var(--line)', alignItems: 'baseline' }}>
            <span style={{ color: 'var(--faint)', flexShrink: 0 }}>{format(parseISO(r.created_at.replace(' ', 'T') + 'Z'), 'MMM d HH:mm:ss')}</span>
            <span style={{ width: 46, flexShrink: 0, fontWeight: 700, fontSize: 10.5, color: TONE[r.level] }}>{r.level.toUpperCase()}</span>
            <span style={{ width: 80, flexShrink: 0, color: 'var(--coral)' }}>{r.source}</span>
            <span style={{ color: 'var(--ink-soft)' }}>{r.message}{r.meta && <span className="muted"> {r.meta}</span>}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

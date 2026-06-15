import { useEffect, useState, useCallback } from 'react';
import { startOfWeek, addDays, addWeeks, format, isSameDay, parseISO } from 'date-fns';
import { api } from '../api.js';
import { useUi } from '../theme.jsx';
import { Icon } from '../icons.jsx';
import { fmtTime, fmtDuration, TYPE_LABEL } from '../format.js';

const START_H = 8, END_H = 19, HPX = 46;

export default function CalendarView() {
  const ui = useUi();
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [data, setData] = useState({ meetings: [], events: [] });

  const load = useCallback(() => {
    api.get('/calendar/week?from=' + encodeURIComponent(anchor.toISOString())).then(setData);
  }, [anchor]);
  useEffect(() => { load(); }, [load]);

  const days = Array.from({ length: 7 }, (_, i) => addDays(anchor, i));
  const hours = Array.from({ length: END_H - START_H }, (_, i) => START_H + i);
  const today = new Date();

  function place(iso, durMin) {
    const d = parseISO(iso);
    const top = (d.getHours() + d.getMinutes() / 60 - START_H) * HPX;
    const height = Math.max(18, (durMin / 60) * HPX - 3);
    return { top, height };
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div><h1>Calendar</h1><p>Week of {format(anchor, 'MMM d, yyyy')} · click a meeting to open it.</p></div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="icon-btn" onClick={() => setAnchor((a) => addWeeks(a, -1))}><Icon name="arrowLeft" size={16} /></button>
          <button className="btn btn-sm" onClick={() => setAnchor(startOfWeek(new Date(), { weekStartsOn: 1 }))}>Today</button>
          <button className="icon-btn" onClick={() => setAnchor((a) => addWeeks(a, 1))}><Icon name="arrowRight" size={16} /></button>
          <button className="btn btn-primary btn-sm" onClick={() => ui.openMeeting({ onSaved: load })}><Icon name="plus" size={15} /> Schedule</button>
        </div>
      </div>

      <div className="cal-grid">
        <div className="cal-corner" />
        {days.map((d) => (
          <div key={d.toISOString()} className={'cal-head' + (isSameDay(d, today) ? ' today' : '')}>
            {format(d, 'EEE')} <span className="num" style={{ marginLeft: 4 }}>{format(d, 'd')}</span>
          </div>
        ))}

        {hours.map((h) => (
          <div key={'r' + h} style={{ display: 'contents' }}>
            <div className="cal-hour">{String(h).padStart(2, '0')}:00</div>
            {days.map((d, di) => (
              <div key={di + '-' + h} className="cal-cell" style={{ height: HPX, position: 'relative' }}>
                {h === START_H && data.meetings.filter((m) => isSameDay(parseISO(m.start_at), d)).map((m) => {
                  const pos = place(m.start_at, m.duration_min);
                  return (
                    <div key={m.id} className="cal-event" title={m.title}
                      style={{ top: pos.top, height: pos.height, background: m.organizer_color || 'var(--primary)' }}
                      onClick={() => ui.openMeeting({ meeting: m, onSaved: load })}>
                      <div style={{ fontWeight: 700 }}>{m.title}</div>
                      <div style={{ opacity: 0.85 }}>{fmtTime(m.start_at)} · {fmtDuration(m.duration_min)}</div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { api } from '../api.js';
import { useUi } from '../theme.jsx';
import { Icon } from '../icons.jsx';
import { initials, fmtDateTime, TYPE_LABEL } from '../format.js';

const NOTE_TEMPLATE = `## Agenda\n- \n\n## Decisions\n- \n\n## Action items\n- [ ] \n\n## Attendees\n`;

export default function MeetingModal() {
  const ui = useUi();
  const { meeting, defaults = {}, onSaved } = ui.meetingModal;
  const editing = !!meeting;
  const [employees, setEmployees] = useState([]);
  const [check, setCheck] = useState(null);
  const [busy, setBusy] = useState(false);
  const checkTimer = useRef(null);

  const init = meeting
    ? { ...meeting, date: format(parseISO(meeting.start_at), 'yyyy-MM-dd'), time: format(parseISO(meeting.start_at), 'HH:mm'),
        participant_ids: meeting.participants.map((p) => p.id) }
    : { title: '', description: '', organizer_id: defaults.organizer_id || '', participant_ids: [],
        date: defaults.date || format(new Date(), 'yyyy-MM-dd'), time: defaults.time || '10:00',
        duration_min: 30, meeting_type: 'zoom', location: '', recording_link: '', notes: '' };
  const [form, setForm] = useState(init);

  useEffect(() => { api.get('/employees').then(setEmployees); }, []);

  const startISO = useMemo(() => {
    try { return new Date(`${form.date}T${form.time}`).toISOString(); } catch { return null; }
  }, [form.date, form.time]);

  const allParticipants = useMemo(() => {
    const s = new Set(form.participant_ids.map(Number));
    if (form.organizer_id) s.add(Number(form.organizer_id));
    return [...s];
  }, [form.participant_ids, form.organizer_id]);

  // Debounced conflict check.
  useEffect(() => {
    if (!startISO || !allParticipants.length) { setCheck(null); return; }
    clearTimeout(checkTimer.current);
    checkTimer.current = setTimeout(() => {
      api.post('/meetings/check', {
        participant_ids: allParticipants, start_at: startISO,
        duration_min: Number(form.duration_min), exclude_meeting_id: meeting?.id || null,
      }).then(setCheck).catch(() => {});
    }, 350);
  }, [startISO, allParticipants.join(','), form.duration_min]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleParticipant = (id) => setForm((f) => ({
    ...f, participant_ids: f.participant_ids.includes(id) ? f.participant_ids.filter((x) => x !== id) : [...f.participant_ids, id],
  }));
  const applySuggestion = (iso) => {
    const d = parseISO(iso);
    setForm((f) => ({ ...f, date: format(d, 'yyyy-MM-dd'), time: format(d, 'HH:mm') }));
  };

  async function save() {
    if (!form.title.trim()) return ui.toast('warn', 'Title required');
    if (!allParticipants.length) return ui.toast('warn', 'Add at least one participant');
    setBusy(true);
    const payload = {
      title: form.title, description: form.description, organizer_id: form.organizer_id || null,
      start_at: startISO, duration_min: Number(form.duration_min), location: form.location,
      meeting_type: form.meeting_type, recording_link: form.recording_link, notes: form.notes,
      participant_ids: form.participant_ids.map(Number),
    };
    try {
      if (editing) await api.put(`/meetings/${meeting.id}`, payload);
      else await api.post('/meetings', payload);
      ui.toast('success', editing ? 'Meeting updated' : 'Meeting scheduled', form.title);
      onSaved && onSaved();
      ui.closeMeeting();
    } catch (e) { ui.toast('error', 'Could not save', e.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && ui.closeMeeting()}>
      <div className="dialog" style={{ width: 600, maxWidth: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px', borderBottom: '1px solid var(--line)' }}>
          <h3 className="section-title">{editing ? 'Edit meeting' : 'Schedule meeting'}</h3>
          <button className="icon-btn" onClick={ui.closeMeeting}><Icon name="x" size={16} /></button>
        </div>

        <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="field" style={{ margin: 0 }}>
            <label className="field-label">Topic</label>
            <input className="input" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Meeting topic" autoFocus />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label className="field-label">Description</label>
            <textarea className="textarea" style={{ minHeight: 56, fontFamily: 'var(--fs)' }} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Agenda / purpose…" />
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <div className="field" style={{ margin: 0 }}>
              <label className="field-label">Organizer</label>
              <select className="select" value={form.organizer_id} onChange={(e) => set('organizer_id', e.target.value)}>
                <option value="">— Select —</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label className="field-label">Type</label>
              <select className="select" value={form.meeting_type} onChange={(e) => set('meeting_type', e.target.value)}>
                {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>

          <div className="grid-3" style={{ gap: 12 }}>
            <div className="field" style={{ margin: 0 }}><label className="field-label">Date</label><input className="input" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} /></div>
            <div className="field" style={{ margin: 0 }}><label className="field-label">Time</label><input className="input" type="time" value={form.time} onChange={(e) => set('time', e.target.value)} /></div>
            <div className="field" style={{ margin: 0 }}>
              <label className="field-label">Duration</label>
              <select className="select" value={form.duration_min} onChange={(e) => set('duration_min', e.target.value)}>
                {[15, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m} min</option>)}
              </select>
            </div>
          </div>

          <div className="field" style={{ margin: 0 }}>
            <label className="field-label">{form.meeting_type === 'in_person' ? 'Location' : 'Recording / meeting link'}</label>
            {form.meeting_type === 'in_person'
              ? <input className="input" value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="Room / address" />
              : <input className="input" value={form.recording_link} onChange={(e) => set('recording_link', e.target.value)} placeholder="https://…" />}
          </div>

          <div className="field" style={{ margin: 0 }}>
            <label className="field-label">Participants ({allParticipants.length})</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {employees.map((e) => {
                const on = form.participant_ids.includes(e.id) || Number(form.organizer_id) === e.id;
                const isOrg = Number(form.organizer_id) === e.id;
                return (
                  <button key={e.id} type="button" onClick={() => !isOrg && toggleParticipant(e.id)}
                    style={{ height: 30, padding: '0 11px', borderRadius: 8, fontSize: 12, fontWeight: 600, border: '1px solid',
                      borderColor: on ? e.color : 'var(--line-2)', background: on ? e.color : 'var(--paper)',
                      color: on ? '#fff' : 'var(--ink-soft)', opacity: isOrg ? 0.85 : 1, cursor: isOrg ? 'default' : 'pointer' }}>
                    {e.name}{isOrg ? ' (org)' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conflict + suggestions */}
          {check && check.conflicts.length > 0 && (
            <div style={{ border: '1px solid var(--coral)', background: 'var(--coral-soft)', borderRadius: 'var(--radius-sm)', padding: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--coral)', fontWeight: 700, fontSize: 13 }}>
                <Icon name="alert" size={15} /> {check.conflicts.length} participant(s) have a conflict
              </div>
              {check.conflicts.map((c) => (
                <div key={c.employeeId} style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 5 }}>
                  <b>{c.employeeName}</b>: {c.conflicts.map((x) => x.title).join(', ')}
                </div>
              ))}
              {check.suggestions.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <div className="eyebrow" style={{ marginBottom: 6 }}>Suggested free slots</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {check.suggestions.map((s) => (
                      <button key={s.start} className="btn btn-sm" onClick={() => applySuggestion(s.start)}>{fmtDateTime(s.start)}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          {check && check.ok && allParticipants.length > 0 && (
            <div style={{ color: 'var(--teal)', fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={15} /> Everyone is free at this time.
            </div>
          )}

          {editing && (
            <div className="field" style={{ margin: 0 }}>
              <label className="field-label">Post-meeting notes
                <button type="button" className="btn btn-sm btn-ghost" style={{ marginLeft: 8, height: 24 }} onClick={() => set('notes', form.notes || NOTE_TEMPLATE)}>Insert template</button>
              </label>
              <textarea className="textarea" value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} placeholder="Notes…" />
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 9, padding: '0 22px 20px' }}>
          <button className="btn btn-ghost" onClick={ui.closeMeeting}>Cancel</button>
          <button className="btn btn-primary" disabled={busy} onClick={save}><Icon name="check" size={15} /> {editing ? 'Save' : 'Schedule'}</button>
        </div>
      </div>
    </div>
  );
}

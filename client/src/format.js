import { format, parseISO, formatDistanceToNow, isToday, isTomorrow } from 'date-fns';

const p = (d) => (typeof d === 'string' ? parseISO(d) : d);

export const fmtDate = (d, f = 'MMM d') => (d ? format(p(d), f) : '—');
export const fmtTime = (d) => (d ? format(p(d), 'HH:mm') : '—');
export const fmtDateTime = (d) => (d ? format(p(d), 'MMM d, HH:mm') : '—');

export function fmtWhen(d) {
  if (!d) return '—';
  const date = p(d);
  if (isToday(date)) return `Today, ${format(date, 'HH:mm')}`;
  if (isTomorrow(date)) return `Tomorrow, ${format(date, 'HH:mm')}`;
  return format(date, 'EEE MMM d, HH:mm');
}

export const fromNow = (d) => (d ? formatDistanceToNow(p(d), { addSuffix: true }) : '');

export function fmtDuration(min) {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export const initials = (name) =>
  (name || '?').split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();

export const TYPE_LABEL = { zoom: 'Zoom', teams: 'Teams', google_meet: 'Google Meet', in_person: 'In person' };

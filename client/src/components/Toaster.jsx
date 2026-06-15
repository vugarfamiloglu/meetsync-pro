import { useUi } from '../theme.jsx';
import { Icon } from '../icons.jsx';

const META = {
  success: { icon: 'check', color: 'var(--teal)', bg: 'var(--teal-soft)' },
  error: { icon: 'x', color: 'var(--danger)', bg: 'var(--danger-soft)' },
  info: { icon: 'bolt', color: 'var(--primary)', bg: 'var(--primary-soft)' },
  warn: { icon: 'alert', color: 'var(--amber)', bg: 'var(--amber-soft)' },
};

export default function Toaster() {
  const { toasts } = useUi();
  return (
    <div className="toaster">
      {toasts.map((t) => {
        const m = META[t.kind] || META.info;
        return (
          <div key={t.id} className="toast">
            <span className="ic" style={{ background: m.bg, color: m.color }}><Icon name={m.icon} size={15} /></span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{t.title}</div>
              {t.msg && <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{t.msg}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

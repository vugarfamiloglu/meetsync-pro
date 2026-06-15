import { useUi } from '../theme.jsx';

export default function ConfirmModal() {
  const { confirm, resolveConfirm } = useUi();
  if (!confirm) return null;
  return (
    <div className="overlay" style={{ placeItems: 'center' }} onMouseDown={(e) => e.target === e.currentTarget && resolveConfirm(false)}>
      <div className="dialog confirm-box">
        <h3 className="section-title">{confirm.title}</h3>
        {confirm.message && <p className="muted" style={{ fontSize: 13, margin: '8px 0 18px' }}>{confirm.message}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 9 }}>
          <button className="btn btn-ghost" onClick={() => resolveConfirm(false)}>Cancel</button>
          <button className={'btn ' + (confirm.danger ? 'btn-danger' : 'btn-primary')} onClick={() => resolveConfirm(true)}>
            {confirm.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

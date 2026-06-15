import { useEffect, useRef } from 'react';

/** Table with drag-to-resize columns, persisted to localStorage by storageKey. */
export default function ResizableTable({ columns, rows, rowKey, storageKey, onRowClick }) {
  const ref = useRef(null);

  useEffect(() => {
    const table = ref.current;
    if (!table) return;
    const key = 'ms-cols-' + storageKey;
    const ths = Array.from(table.tHead.rows[0].cells);
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch {}

    let cg = table.querySelector('colgroup');
    if (cg) cg.remove();
    cg = document.createElement('colgroup');
    ths.forEach((th, i) => {
      const col = document.createElement('col');
      col.style.width = (saved && saved[i] ? saved[i] : columns[i].width || 150) + 'px';
      cg.appendChild(col);
    });
    table.insertBefore(cg, table.tHead);
    const cols = Array.from(cg.children);

    const cleanups = [];
    ths.forEach((th, i) => {
      if (i === ths.length - 1) return;
      const handle = document.createElement('span');
      handle.className = 'col-resizer';
      th.appendChild(handle);
      const onDown = (e) => {
        e.preventDefault(); e.stopPropagation();
        const startX = e.clientX, startW = cols[i].offsetWidth;
        const move = (ev) => { cols[i].style.width = Math.max(60, startW + ev.clientX - startX) + 'px'; };
        const up = () => {
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          try { localStorage.setItem(key, JSON.stringify(cols.map((c) => c.offsetWidth))); } catch {}
        };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
      };
      handle.addEventListener('pointerdown', onDown);
      cleanups.push(() => handle.remove());
    });
    return () => cleanups.forEach((c) => c());
  }, [storageKey, columns.length]);

  return (
    <div className="table-wrap">
      <table className="data-table" ref={ref}>
        <thead><tr>{columns.map((c) => <th key={c.key} style={{ textAlign: c.align || 'left' }}>{c.header}</th>)}</tr></thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={columns.length}><div className="empty">Nothing here yet.</div></td></tr>
          ) : rows.map((r) => (
            <tr key={rowKey(r)} style={onRowClick ? { cursor: 'pointer' } : undefined} onClick={() => onRowClick && onRowClick(r)}>
              {columns.map((c) => <td key={c.key} style={{ textAlign: c.align || 'left' }}>{c.render(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

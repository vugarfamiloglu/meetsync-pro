import { useState } from 'react';

/** Simple bar chart that reveals the value in a tooltip on hover. */
export default function BarChart({ data, color = 'var(--primary)', suffix = '' }) {
  const [tip, setTip] = useState(null);
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <>
      <div className="bars">
        {data.map((d, i) => (
          <div className="bar-col" key={i}>
            <div
              className="bar"
              style={{ height: `${(d.value / max) * 100}%`, background: d.color || color }}
              onMouseEnter={(e) => setTip({ x: e.clientX, y: e.clientY, d })}
              onMouseMove={(e) => setTip((t) => (t ? { ...t, x: e.clientX, y: e.clientY } : t))}
              onMouseLeave={() => setTip(null)}
            />
            <div className="bar-cap">{d.label}</div>
          </div>
        ))}
      </div>
      {tip && (
        <div className="chart-tip" style={{ left: tip.x + 12, top: tip.y - 10 }}>
          <strong>{tip.d.label}</strong>{tip.d.value}{suffix}
        </div>
      )}
    </>
  );
}

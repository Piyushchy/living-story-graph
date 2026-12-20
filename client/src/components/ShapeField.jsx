import { useState } from 'react';
import { shapePoints } from '@core';

const NAMED = ['circle', 'square', 'diamond', 'hex', 'triangle', 'pentagon', 'octagon', 'star', 'cross'];
const CUSTOM = '__custom';

// What a shape spec looks like, drawn small. Not a shape -> a dashed circle, like the graph's fallback.
export function ShapePreview({ spec, size = 26 }) {
  const pts = shapePoints(spec);
  return (
    <svg className="shapeprev" width={size} height={size} viewBox="-1.2 -1.2 2.4 2.4" aria-hidden="true">
      {pts ? <polygon points={pts.map((p) => p.join(',')).join(' ')} /> : <circle r="1" strokeDasharray={pts === undefined ? '0.3 0.2' : undefined} />}
    </svg>
  );
}

// Pick a named shape, or write your own (ngon(7), star(6, 0.4), poly(0 -1, 1 1, -1 1)).
// The value is the text a type keeps in its CSS as `--shape`.
export default function ShapeField({ value, onChange }) {
  const [custom, setCustom] = useState(() => !NAMED.includes(value));
  const bad = shapePoints(value) === undefined;
  return (
    <span className="shapefield">
      <ShapePreview spec={value} />
      <select aria-label="Shape" value={custom ? CUSTOM : value} onChange={(e) => {
        if (e.target.value === CUSTOM) { setCustom(true); onChange(shapePoints(value) ? value : 'star(6, 0.4)'); } else { setCustom(false); onChange(e.target.value); }
      }}>
        {NAMED.map((s) => <option key={s}>{s}</option>)}
        <option value={CUSTOM}>your own…</option>
      </select>
      {custom && (
        <input type="text" aria-label="Shape spec" value={value} spellCheck={false} onChange={(e) => onChange(e.target.value)}
          placeholder="star(5)  ngon(7)  poly(0 -1, 1 1, -1 1)" aria-invalid={bad} />
      )}
      {bad && <span className="problem" role="alert">Not a shape: the graph shows a circle.</span>}
    </span>
  );
}

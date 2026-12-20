import { Children, useRef } from 'react';

const MIN = 0.1; // no tile smaller than 10% of its split
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Lays its children out in a row or column with a draggable gutter between each pair.
// sizes: shares summing to 1. Drag a gutter, use arrow keys on it, or double-click to reset.
export default function Split({ dir, sizes, onSizes, children }) {
  const box = useRef(null);
  const kids = Children.toArray(children);
  const row = dir === 'row';

  // move the gutter after cell i by `delta` (a share of the whole split)
  const nudge = (base, i, delta) => {
    const pair = base[i] + base[i + 1];
    const a = clamp(base[i] + delta, MIN, pair - MIN);
    onSizes(base.map((s, j) => (j === i ? a : j === i + 1 ? pair - a : s)));
  };
  const drag = (i) => (e) => {
    e.preventDefault();
    const rect = box.current.getBoundingClientRect();
    const total = row ? rect.width : rect.height;
    const from = row ? e.clientX : e.clientY;
    const base = sizes;
    const move = (ev) => nudge(base, i, ((row ? ev.clientX : ev.clientY) - from) / total);
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const key = (i) => (e) => {
    const dec = row ? 'ArrowLeft' : 'ArrowUp';
    const inc = row ? 'ArrowRight' : 'ArrowDown';
    if (e.key === dec || e.key === inc) { e.preventDefault(); nudge(sizes, i, e.key === inc ? 0.03 : -0.03); }
  };

  return (
    <div ref={box} className={`split ${dir}`}>
      {kids.flatMap((k, i) => [
        <div key={`c${i}`} className="cell" style={{ flex: `${sizes[i]} 1 0` }}>{k}</div>,
        i < kids.length - 1 && (
          <div key={`g${i}`} className="gutter" role="separator" tabIndex={0} aria-orientation={row ? 'vertical' : 'horizontal'}
            aria-label="Resize panels (drag, arrow keys, double-click to reset)"
            onPointerDown={drag(i)} onKeyDown={key(i)} onDoubleClick={() => onSizes(null)} />
        ),
      ])}
    </div>
  );
}

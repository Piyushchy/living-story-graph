import { useMemo, useRef } from 'react';
import { quoteAt } from '@core';
import { highlight } from '../lib/highlight.js';

// The chapter text with its linked quotes marked. Selecting text reports where the
// selection is (offset in the text + the quote), clicking a mark jumps to its event.
//   items: [{ quote, at, current, active }]
export default function Prose({ text, items, onSelect, onJump }) {
  const box = useRef(null);
  const parts = useMemo(() => highlight(text, items), [text, items]);

  const read = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount || !box.current) return;
    const r = sel.getRangeAt(0);
    if (!box.current.contains(r.startContainer) || !box.current.contains(r.endContainer)) return;
    const pre = document.createRange();
    pre.selectNodeContents(box.current);
    pre.setEnd(r.startContainer, r.startOffset);
    const chosen = r.toString();
    let start = pre.toString().length;
    if (text.slice(start, start + chosen.length) !== chosen) start = text.indexOf(chosen); // defensive: odd whitespace
    const q = start >= 0 && quoteAt(text, start, start + chosen.length);
    if (q) onSelect(q);
  };
  const jump = (at) => { if (window.getSelection()?.isCollapsed ?? true) onJump(at); };

  return (
    <div className="prose" ref={box} onMouseUp={read} onTouchEnd={read} onKeyUp={read} data-testid="prose">
      {parts.map((p, i) => (p.mark
        ? <mark key={i} className={p.current ? 'cur' : p.active ? '' : 'far'} onClick={() => jump(p.at)}>{p.text}</mark>
        : <span key={i}>{p.text}</span>))}
    </div>
  );
}

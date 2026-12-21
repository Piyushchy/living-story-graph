import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { highlight } from '../lib/highlight.js';

// A real textarea (typing, undo, selection, caret all native) laid over an identical,
// invisible copy of the text in which the linked lines are marked. The textarea is as tall as
// its text and the page scrolls, so the two layers cannot drift apart.
//   items: [{ quote, at, current, active, chosen }]
export default function HighlightArea({ destination, text, items, onText, onCaret, placeholder }) {
  const ta = useRef(null);
  const parts = useMemo(() => highlight(text, items), [text, items]);

  const fit = () => {
    const t = ta.current;
    if (!t) return;
    t.style.height = 'auto';
    t.style.height = `${t.scrollHeight}px`;
  };
  useLayoutEffect(fit, [text]);
  useEffect(() => { // a new width re-wraps the text
    let width = 0;
    const ro = new ResizeObserver(([e]) => { if (e.contentRect.width !== width) { width = e.contentRect.width; fit(); } });
    ro.observe(ta.current.parentElement);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!destination?.quote) return;
    const t = ta.current;
    const start = text.indexOf(destination.quote);
    if (start < 0) return;
    t.blur();
    t.parentElement.querySelector('mark.cur')?.scrollIntoView({ block: 'center' });
  }, [destination]);

  useEffect(() => {
    if (document.activeElement !== ta.current) ta.current.parentElement.querySelector('mark.cur')?.scrollIntoView({ block: 'center' });
  }, [items.find((i) => i.current)?.at.join('.')]);

  const report = () => onCaret({ start: ta.current.selectionStart, end: ta.current.selectionEnd });
  return (
    <div className="hl">
      <div className="hl-back" aria-hidden="true">
        {parts.map((p, i) => (p.mark
          ? <mark key={i} className={`${p.draft ? 'draft ' : p.chosen ? 'on ' : ''}${p.current ? 'cur' : p.active ? '' : 'far'}`}>{p.text}</mark>
          : <span key={i}>{p.text}</span>))}
        {'\n'}
      </div>
      <textarea ref={ta} className="hl-input" value={text} spellCheck onChange={(e) => onText(e.target.value)}
        onSelect={report} onClick={report} onKeyUp={report} placeholder={placeholder} aria-label="Chapter text" />
    </div>
  );
}

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { chapterLabel } from '@core';
import Sure from './Sure.jsx';

// The list is windowed: rows have a fixed height, so only the ones in view (plus a few) exist in
// the page. 5 chapters or 5000 cost the same.
const ROW = 30;
const ROWS = 9; // rows in view
const OVERSCAN = 3;

// "12" finds 12, 120, 121...; anything else is part of a title.
const matching = (list, q) => {
  const s = q.trim().toLowerCase();
  return s ? list.filter((c) => String(c.no).startsWith(s) || chapterLabel(c).toLowerCase().includes(s)) : list;
};

// Search box + windowed list. Arrow keys move, Enter opens, Escape closes.
function Picker({ list, current, onPick, onClose }) {
  const [q, setQ] = useState('');
  const found = useMemo(() => matching(list, q), [list, q]);
  const [active, setActive] = useState(() => Math.max(0, list.findIndex((c) => c.no === current)));
  const [top, setTop] = useState(0);
  const box = useRef(null);

  const reveal = (i) => {
    const el = box.current;
    if (i * ROW < el.scrollTop) el.scrollTop = i * ROW;
    else if ((i + 1) * ROW > el.scrollTop + ROWS * ROW) el.scrollTop = (i + 1 - ROWS) * ROW;
  };
  const move = (i) => { const n = Math.max(0, Math.min(found.length - 1, i)); setActive(n); reveal(n); };
  useLayoutEffect(() => { box.current.scrollTop = Math.max(0, (active - 3) * ROW); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const keys = {
    ArrowDown: () => move(active + 1), ArrowUp: () => move(active - 1),
    PageDown: () => move(active + ROWS), PageUp: () => move(active - ROWS),
    Enter: () => found[active] && onPick(found[active].no), Escape: onClose,
  };
  const from = Math.max(0, Math.floor(top / ROW) - OVERSCAN);
  const to = Math.min(found.length, Math.floor(top / ROW) + ROWS + OVERSCAN);

  return (
    <div className="chappick" role="dialog" aria-label="Chapters">
      <input autoFocus value={q} aria-label="Find chapter" placeholder="A number or part of a title…" role="combobox" aria-expanded="true" aria-controls="chapter-list"
        aria-activedescendant={found[active] ? `ch-${found[active].id}` : undefined}
        onChange={(e) => { setQ(e.target.value); setActive(0); box.current.scrollTop = 0; }}
        onKeyDown={(e) => { if (keys[e.key]) { e.preventDefault(); keys[e.key](); } }} />
      <div ref={box} id="chapter-list" className="plist" role="listbox" aria-label="Chapter list" style={{ height: Math.min(found.length, ROWS) * ROW }}
        onScroll={(e) => setTop(e.currentTarget.scrollTop)}>
        <div style={{ height: found.length * ROW }}>
          {found.slice(from, to).map((c, k) => (
            <div key={c.id} id={`ch-${c.id}`} role="option" aria-selected={c.no === current} className={from + k === active ? 'act' : ''}
              style={{ top: (from + k) * ROW, height: ROW }} onClick={() => onPick(c.no)}>
              <b>{c.no}</b><span>{chapterLabel(c)}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="muted">{found.length ? `${found.length} of ${list.length} chapters` : 'No chapter matches.'}</p>
    </div>
  );
}

// Which chapter you are in, and how to get to another: previous / next, a number to jump to, and the
// title, which opens the searchable list. The open chapter can be renamed, moved and deleted right here.
export default function ChapterStrip({ list, current, eventCount, onPick, onRename, onMove, onRemove, onAdd, onImport }) {
  const [menu, setMenu] = useState(false);
  const [draft, setDraft] = useState(String(current));
  const wrap = useRef(null);
  const open = list.find((c) => c.no === current);

  useEffect(() => { setDraft(String(current)); }, [current]);
  useEffect(() => {
    if (!menu) return undefined;
    const away = (e) => { if (!wrap.current?.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [menu]);

  const go = (no) => { onPick(no); setMenu(false); };
  const jump = () => { const n = Math.min(list.length, Math.max(1, parseInt(draft, 10) || current)); go(n); setDraft(String(n)); };

  return (
    <div className="strip" ref={wrap}>
      <div className="chapnav">
        <button type="button" disabled={current <= 1} onClick={() => go(current - 1)} aria-label="Previous chapter" title="Previous chapter">‹</button>
        <input className="chapno" inputMode="numeric" aria-label="Chapter number" value={draft} onFocus={(e) => e.target.select()}
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && jump()} onBlur={() => setDraft(String(current))} />
        <span className="muted">of {list.length}</span>
        <button type="button" className="chaptitle" aria-haspopup="dialog" aria-expanded={menu} onClick={() => setMenu(!menu)} title="Find a chapter">
          <span>{open ? chapterLabel(open) : ''}</span><span aria-hidden="true">▾</span>
        </button>
        <button type="button" disabled={current >= list.length} onClick={() => go(current + 1)} aria-label="Next chapter" title="Next chapter">›</button>
        <button type="button" className="add" onClick={onAdd} aria-label="New chapter" title="New chapter">＋</button>
        <button type="button" className="add" onClick={onImport} title="Paste a whole novel">Import…</button>
      </div>
      {menu && <Picker list={list} current={current} onPick={go} onClose={() => setMenu(false)} />}
      {open && (
        <div className="line chapterbar">
          <input value={open.title} onChange={(e) => onRename(open.id, e.target.value)} aria-label="Chapter title" />
          <button type="button" disabled={open.no === 1} onClick={() => onMove(open.id, open.no - 1)} aria-label="Move chapter earlier" title="Move earlier">←</button>
          <button type="button" disabled={open.no === list.length} onClick={() => onMove(open.id, open.no + 1)} aria-label="Move chapter later" title="Move later">→</button>
          <Sure ask={eventCount ? `Delete + ${eventCount} link${eventCount > 1 ? 's' : ''}?` : 'Delete?'} aria-label="Delete chapter" onYes={() => onRemove(open.id)}>Delete</Sure>
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { cmp, isPrimary } from '@core';
import Prose from './Prose.jsx';
import Composer from './Composer.jsx';

// The reading pane: pick a chapter (it follows the cursor until you choose one), read it with
// every linked line marked, select a line to link it. Quotes of the current focus are brighter.
export default function Reader({ chapterList, chapters, events, focused, cursor, go, ctx, onLink }) {
  const [pick, setPick] = useState(null); // a chapter chosen by hand; null = follow the cursor
  const [sel, setSel] = useState(null);
  const [note, setNote] = useState('');
  const box = useRef(null);
  const chapter = chapterList.some((c) => c.no === pick) ? pick : cursor[0] || 1;
  const text = chapters[chapter];

  useEffect(() => { setPick(null); }, [cursor[0]]);
  useEffect(() => { setSel(null); }, [chapter]);
  useEffect(() => { box.current?.querySelector('mark.cur')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [cursor]);

  const items = useMemo(() => {
    const live = new Set(focused.map((e) => e.id));
    return events
      .filter((e) => isPrimary(e) && e.quote && e.at[0] === chapter)
      .map((e) => ({ quote: e.quote, at: e.at, current: cmp(e.at, cursor) === 0, active: live.has(e.id) }));
  }, [events, focused, cursor, chapter]);

  const commit = (draft) => {
    const ev = onLink(draft);
    setSel(null);
    setNote(`Linked as event ${ev.at[0]}.${ev.at[1]}`);
    window.getSelection()?.removeAllRanges();
  };

  if (!chapterList.length) return <p className="muted">No chapters yet. Add one in the Chapters tab.</p>;
  return (
    <div className="reader" ref={box}>
      <div className="readbar">
        <select value={chapter} onChange={(e) => setPick(+e.target.value)} aria-label="Chapter">
          {chapterList.map((c) => <option key={c.id} value={c.no}>{c.no}. {c.title}</option>)}
        </select>
        <span className="muted">{note || 'Select a line to link it'}</span>
      </div>
      <Prose text={text ?? ''} items={items} onSelect={(q) => { setNote(''); setSel({ chapter, ...q }); }} onJump={go} />
      {sel && <Composer key={`${sel.chapter}:${sel.start}`} sel={sel} text={text} ctx={ctx} onCommit={commit} onCancel={() => setSel(null)} />}
    </div>
  );
}

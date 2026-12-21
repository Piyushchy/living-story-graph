import { useState } from 'react';
import { slotFor } from '@core';
import EntityPicker from './compose/EntityPicker.jsx';
import TypeForm from './TypeForm.jsx';

// Docked under the reader once words are selected: "who or what is it?" One question.
// It only gathers the answer; the story changes in core's addLink (via onCommit). Everything
// else (what happens, where, facts, status) is said afterwards, on the line's own card.
export default function Composer({ sel, ctx, text, onCommit, onCancel, onNewType, children }) {
  const [made, setMade] = useState(null); // a type just made with "+ New type": the next new one is made as it
  const [alias, setAlias] = useState(false);
  const n = slotFor(ctx.events, text, sel.chapter, sel.start);
  const link = (pick) => onCommit({ kind: 'entity', chapter: sel.chapter, start: sel.start, quote: sel.quote, picks: [{ ...pick, how: 'appeared' }], alias: alias && !!pick.id });

  return (
    <section className="composer" aria-label="Link the selected line">
      <header>
        <q>{sel.quote.length > 90 ? `${sel.quote.slice(0, 90)}…` : sel.quote}</q>
        <small className="muted">will be event {sel.chapter}.{n}</small>
        <button type="button" className="x" onClick={onCancel} aria-label="Cancel">✕</button>
      </header>
      {children}
      <p className="lab">Who or what is it?</p>
      <EntityPicker key={made} ctx={ctx} makeAs={made} initial={sel.quote.length <= 40 ? sel.quote : ''} placeholder="Name of the person, place or thing…" onPick={link} />
      {ctx.entities.length > 0 && sel.quote.length <= 40 && (
        <label className="tick"><input type="checkbox" checked={alias} onChange={(e) => setAlias(e.target.checked)} /> “{sel.quote.trim()}” is another name for an existing one, from here on</label>
      )}
      {onNewType && <TypeForm types={ctx.types} onCreate={(name, base, vars) => { const id = onNewType(name, base, vars); if (id) setMade(id); return id; }} />}
    </section>
  );
}

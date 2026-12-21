import Sheet from './compose/Sheet.jsx';
import { useState } from 'react';
import { fieldOf, nameLike, slotFor } from '@core';
import EntityPicker from './compose/EntityPicker.jsx';
import TypeForm from './TypeForm.jsx';

// Docked under the reader once words are selected: "who or what is it?" One question.
// It only gathers the answer; the story changes in core's addLink (via onCommit). Everything
// else (what happens, where, facts, status) is said afterwards, on the line's own card.
export default function Composer({ sel, ctx, text, onCommit, onCancel, onNewType, children }) {
  const [made, setMade] = useState(null); // a type just made with "+ New type": the next new one is made as it
  const [alias, setAlias] = useState(false);
  const n = slotFor(ctx.events, text, sel.chapter, sel.start);
  const rows = sel.quote.split(/\n/).filter((line) => line.trim()).map((line) => fieldOf(line, ctx));
  const sheet = rows.every(Boolean) && (rows.length > 1 || /^name$/i.test(rows[0]?.field));
  const kv = fieldOf(sel.quote, ctx); // "Age: 23": the answer is whose it is, and the fact is recorded with it
  const name = nameLike(sel.quote); // only words shaped like a name are worth putting in the box
  const link = (pick) => onCommit({ kind: 'entity', chapter: sel.chapter, start: sel.start, quote: sel.quote, picks: [{ ...pick, how: 'appeared' }], alias: alias && name && !!pick.id, ...(kv && { fact: kv }) });

  return (
    <section className="composer" aria-label="Link the selected line">
      <header>
        <q>{sel.quote.length > 90 ? `${sel.quote.slice(0, 90)}…` : sel.quote}</q>
        <small className="muted">will be event {sel.chapter}.{n}</small>
        <button type="button" className="x" onClick={onCancel} aria-label="Cancel">✕</button>
      </header>
      {sheet ? <Sheet key={sel.quote} rows={rows} ctx={ctx} sel={sel} onCommit={onCommit} /> : <>
      {children}
      <p className="lab">{kv ? `Whose ${kv.field.toLowerCase()} is it?` : 'Who or what is it?'}</p>
      <EntityPicker key={made} ctx={ctx} makeAs={made} initial={name ? sel.quote : ''} placeholder="Name of the person, place or thing…" onPick={link} />
      {ctx.entities.length > 0 && name && (
        <label className="tick"><input type="checkbox" checked={alias} onChange={(e) => setAlias(e.target.checked)} /> “{sel.quote.trim()}” is another name for the one I pick, from here on</label>
      )}
      {onNewType && <TypeForm types={ctx.types} onCreate={(name, base, vars) => { const id = onNewType(name, base, vars); if (id) setMade(id); return id; }} />}
      </>}
    </section>
  );
}

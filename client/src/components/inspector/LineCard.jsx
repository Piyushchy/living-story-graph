import { label, tagged, withEntity, withoutEmit, withoutEntity, inPipes, chains } from '@core';
import EntityPicker from '../compose/EntityPicker.jsx';
import Sure from '../Sure.jsx';
import Says from './Says.jsx';
import Chain from './Chain.jsx';
import AddSays from './AddSays.jsx';

// What is already attached to a linked line, all editable in place: who is in it (and whether they
// appear or are only mentioned), what it says (a fact, a place, a relationship, a status change), and
// what happens. Nothing here needs a "delete and redo".
export default function LineCard({ ev, ctx, s, onOpen }) {
  const nm = (id) => tagged(ctx.names.get(id)) || ctx.entities.find((e) => e.id === id)?.name || id;
  const put = s.putEvent;
  const paths = chains(inPipes(ev.emits)); // places and "in" joins read as chains
  const inChain = new Set(paths.flat().map((p) => p.i));
  const rest = (ev.emits ?? []).map((x, i) => [x, i]).filter(([, i]) => !inChain.has(i));
  return (
    <section className="card" aria-label="This line">
      <header className="cardhead">
        <b>{label(ev.at)}</b>
        <q>{ev.quote.length > 80 ? `${ev.quote.slice(0, 80)}…` : ev.quote}</q>
        <Sure className="x" ask="Delete this link?" aria-label="Delete this link" onYes={() => s.unlink(ev.id)}>✕</Sure>
      </header>

      <div className="field"><span className="lab">Who and what is in it</span>
        <div className="chipsrow">
          {(ev.entities ?? []).map((id) => {
            const how = ev.how?.[id] ?? 'appeared';
            return (
              <span key={id} className="pickchip">
                <button type="button" className="linkbtn" onClick={() => onOpen(id)} title="Open">{nm(id)}</button>
                <button type="button" className="how" title="Click to switch between appeared and mentioned" aria-label={`${nm(id)} ${how} here, switch`}
                  onClick={() => put({ ...ev, how: { ...ev.how, [id]: how === 'appeared' ? 'mentioned' : 'appeared' } })}>{how}</button>
                <button type="button" className="x" onClick={() => put(withoutEntity(ev, id))} aria-label={`Remove ${nm(id)} from this line`}>✕</button>
              </span>
            );
          })}
          {!(ev.entities ?? []).length && <span className="muted">Nobody yet.</span>}
        </div>
        <EntityPicker ctx={ctx} placeholder="Add a person, place or thing…" onPick={(p) => put(withEntity(ev, s.entityFor(p)))} />
      </div>

      <div className="field"><span className="lab">This line says</span>
        {paths.map((path) => <Chain key={path[0].i} path={path} nm={nm} onOpen={onOpen} onCut={(i) => put(withoutEmit(ev, i))} />)}
        {rest.map(([x, i]) => <Says key={i} emit={x} i={i} ev={ev} nm={nm} put={put} onRemove={() => put(withoutEmit(ev, i))} />)}
        {!(ev.emits ?? []).length && <span className="muted">Nothing about facts, places, relationships or status yet.</span>}
        <AddSays ev={ev} ctx={ctx} s={s} put={put} nm={nm} />
      </div>

      <div className="field"><span className="lab">What happens</span>
        <input value={ev.text ?? ''} onChange={(e) => put({ ...ev, text: e.target.value })} aria-label="What happens" />
      </div>
    </section>
  );
}


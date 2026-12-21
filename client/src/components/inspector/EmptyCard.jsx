import EntityPicker from '../compose/EntityPicker.jsx';
import VisManager from '../VisManager.jsx';
import StyleEditor from '../StyleEditor.jsx';
import { label, tagged } from '@core';

// What shows when nothing is chosen: say what can be done, and offer a way to find things.
export default function EmptyCard({ ctx, s, onOpen }) {
  return (
    <section className="card" aria-label="Getting started">
      <EntityPicker ctx={ctx} allowNew={false} placeholder="Find a person, place or thing…" onPick={(p) => p.id && onOpen(p.id)} />
      <details>
        <summary>Show or hide things on the graph</summary>
        <VisManager rows={s.vis.map((r) => ({ ...r, name: tagged(s.graph.labels.get(r.id) ?? r) }))} cursorLabel={label(s.cursor)} onSet={s.pin} />
      </details>
      <details open className="cssfile">
        <summary>Edit colors, shapes and CSS files</summary>
        <StyleEditor types={ctx.types} setVar={s.setVar} newType={s.newType} removeType={s.removeType} />
      </details>
    </section>
  );
}

import EntityPicker from '../compose/EntityPicker.jsx';
import VisManager from '../VisManager.jsx';
import StyleEditor from '../StyleEditor.jsx';
import { label, tagged } from '@core';

// What shows when nothing is chosen: say what can be done, and offer a way to find things.
export default function EmptyCard({ ctx, s, onOpen }) {
  return (
    <section className="card" aria-label="Getting started">
      <h3>Link your story</h3>
      <ol className="steps">
        {!s.story.events.length && <li><b>Write or paste your story</b> on the left. You can fix holes in it any time; links follow your edits.</li>}
        <li><b>Select some words</b> in the text. You will be offered what they look like.</li>
        <li><b>Click a linked line</b> (it is underlined) to see what it is linked to, and change it.</li>
        <li><b>Click a dot</b> on the graph to see that person, place or thing.</li>
      </ol>
      {!s.story.events.length && s.sync === 'offline' && <p className="muted">Just looking? <button type="button" className="linkbtn" onClick={() => s.startOver(true)}>Open the sample story</button> to see a finished one.</p>}
      <EntityPicker ctx={ctx} allowNew={false} placeholder="Find a person, place or thing…" onPick={(p) => p.id && onOpen(p.id)} />
      <details>
        <summary>Show or hide things on the graph</summary>
        <VisManager rows={s.vis.map((r) => ({ ...r, name: tagged(s.graph.labels.get(r.id) ?? r) }))} cursorLabel={label(s.cursor)} onSet={s.pin} />
      </details>
      <details className="cssfile">
        <summary>How each kind looks (advanced)</summary>
        <StyleEditor types={ctx.types} setVar={s.setVar} newType={s.newType} removeType={s.removeType} />
      </details>
    </section>
  );
}

import Composer from '../Composer.jsx';
import Suggest from './Suggest.jsx';
import LineCard from './LineCard.jsx';
import EntityCard from './EntityCard.jsx';
import EmptyCard from './EmptyCard.jsx';

// One panel that always shows the thing you are working on:
//   words just selected      -> what they look like (guesses) and how to link them
//   a linked line            -> what it is linked to, editable
//   a dot on the graph       -> that entity
//   nothing                  -> how to start
// `entityId` wins while it is the most recent thing you chose (tracked by the parent in `on`).
export default function Inspector({ on, fresh, line, entityId, text, sel, ctx, s, onOpen, onClose, onCommit, onCancel }) {
  const entity = entityId && ctx.entities.find((e) => e.id === entityId);
  const raw = line && s.story.events.find((e) => e.id === line.id);

  if (entity && (on === 'graph' || (!fresh && !raw))) return <div className="inspect"><EntityCard entity={entity} ctx={ctx} s={s} cursor={s.cursor} onClose={onClose} /></div>;
  if (fresh) {
    return (
      <div className="inspect">
        <Composer key={`${sel.chapter}:${fresh.start}`} sel={{ chapter: sel.chapter, ...fresh }} text={text} ctx={ctx} onCommit={onCommit} onCancel={onCancel} onNewType={s.newType}>
          <Suggest quote={fresh.quote} before={text.slice(Math.max(0, fresh.start - 800), fresh.start)} ctx={ctx} onCommit={(d) => onCommit({ chapter: sel.chapter, start: fresh.start, quote: fresh.quote, ...d })} />
        </Composer>
      </div>
    );
  }
  if (raw) return <div className="inspect"><LineCard key={raw.id} ev={raw} ctx={ctx} s={s} onOpen={onOpen} /></div>;
  return <div className="inspect"><EmptyCard ctx={ctx} s={s} onOpen={onOpen} /></div>;
}

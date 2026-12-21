import { presenceOf } from '../../log/presence.js';
import { useMemo, useState } from 'react';
import Paging from '../../log/Paging.jsx';

export default function PresenceHistory({ events, id, go }) {
  const [start,move] = useState(0);
  const chapters = useMemo(() => {
    const first = new Map();
    for (const e of events) {
      if (!e.entities?.includes(id)) continue;
      const old = first.get(e.at[0]);
      if (!old || old.at[1] > e.at[1]) first.set(e.at[0],e);
    }
    return [...first.values()].sort((a,b) => a.at[0]-b.at[0]);
  },[events,id]);
  if (!chapters.length) return null;
  const offset = start < chapters.length ? start : 0;
  return <details>
    <summary>Chapter presence · {chapters.length}</summary>
    {chapters.slice(offset,offset+6).map((e) =>
      <button key={e.id} type="button" className="linkbtn block" onClick={() => go(e.at)}>
        Chapter {e.at[0]} · {presenceOf(e,id) === 'mentioned' ? 'Mentioned' : 'Appeared'} · {e.text}
      </button>)}
    <Paging count={chapters.length} start={offset} size={6} move={move} />
  </details>;
}

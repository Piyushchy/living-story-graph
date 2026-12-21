import CloneGroup from './CloneGroup.jsx';
import { label, tagged } from '@core';

// Read the cursor's folded state. The same panel follows a selection or playback.
export default function Attributes({ pin, s, subject, current, choose, edit, byId, jump }) {
  const ids = subject ? [subject] : current?.entities ?? [];
  if (!ids.length) return null;
  const title = (id) => tagged(s.names.get(id)) || byId[id]?.name;
  return <section aria-label="Current attributes" className="snapshot">
    <header><b>Attributes · {label(s.cursor)}</b>
      {ids.map((id) => <button key={id} aria-pressed={id === subject}
        onClick={() => choose(subject === id ? null : id)}>{title(id)}{subject && ' ×'}</button>)}
      {current && (!subject || current.entities?.includes(subject)) && <button className="primary" onClick={() => edit(current)}>Edit event</button>}
    </header>
    <CloneGroup s={s} id={subject} choose={choose} />
    {ids.map((id) => {
      const facts = Object.values(s.state.facts[id] ?? {});
      const name = title(id);
      const names = [...new Set([byId[id]?.name,...s.story.aliases.filter((a) => a.entity === id &&
        (a.from[0] < s.cursor[0] || a.from[0] === s.cursor[0] && a.from[1] <= s.cursor[1])).map((a) => a.text)])];
      const edges = s.state.relations.filter((r) => r.from === id || r.to === id);
      const state = s.state.status[id]?.state ?? s.story.types[byId[id]?.type]?.state;
      return <div key={id} className="values">
        {ids.length > 1 && <b>{name}</b>}
        {names.some((n) => n !== name) && <span>Also known as <strong>{names.filter((n) => n !== name).join(', ')}</strong></span>}
        {state && <span>Status <strong>{state}</strong></span>}
        {s.state.locatedAt[id] && <span>At <strong>{title(s.state.locatedAt[id])}</strong></span>}
        {s.state.parentOf[id] && <span>Inside <strong>{title(s.state.parentOf[id])}</strong></span>}
        {facts.map((f) => <span key={f.field}><button title={'Go to '+label(f.at)}
          onClick={() => jump(s.story.events.find((e) => label(e.at) === label(f.at)) ?? f)}>
          {f.field} <strong>{f.value}</strong> <small>{label(f.at)}</small></button>
          <button aria-label={'Pin '+f.field} title="Follow this attribute in a tile" onClick={() => pin({kind:'fact',owner:id,field:f.field,title:name+' · '+f.field})}>＋</button></span>)}
        {edges.map((r) => <button key={r.id} onClick={() => choose(r.from === id ? r.to : r.from)}>
          {title(r.from)} <strong>{r.label || r.tone}</strong> {title(r.to)}</button>)}
      </div>;
    })}
  </section>;
}

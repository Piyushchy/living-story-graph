import { label } from '@core';
import Tree from './Tree.jsx';

export function headline(event) {
  const text = (event.text || event.quote || 'Chapter note').replace(/\s+/g,' ').trim();
  return text.length > 90 ? text.slice(0,87)+'…' : text;
}

export default function EventRow({ pin, issue, group, current, open, toggle, jump, edit, hidden, hide, byId, titleFor, names: titles }) {
  const {event} = group[0];
  const title = (id) => {
    const at = titleFor(id);
    return titles.get(id)?.startsWith(at) ? titles.get(id) : at;
  };
  const names = group.slice(0,2).map((r) => title(r.id)).join(', ');
  return <article className={current ? 'now' : ''}>
    <button className="stamp" title="Go to passage" onClick={() => jump(event)}>{label(event.at)} ↗</button>
    <button className="summary" aria-expanded={open} onClick={toggle}>
      <span>{headline(event)}</span>
      <small>{names}{group.length > 2 && ' +'+(group.length-2)}</small>
    </button>
    <div className="rowActions">
      <button onClick={() => pin({kind:'event',event:event.id,title:'Event '+label(event.at)})}>Pin event</button>
      {current && <button onClick={()=>issue(event)}>+ Quest</button>}
      <button onClick={() => edit(event)}>Edit</button>
    </div>
    {open && <section className="evidence">
      {event.quote ? <><small>Linked passage · Chapter {event.at[0]}</small>
        <blockquote>{event.quote}</blockquote></> : <small>Chapter note · No passage linked</small>}
      {event.quests?.map(q => <p key={q.id}><strong>{q.title}</strong> · {q.status} · {title(q.issuer)} → {q.people.map(title).join(', ')} <button onClick={() => pin({kind:'quests',quest:q.id,owner:q.issuer,title:q.title})}>＋ Follow quest</button></p>)}
      {group.map((r) => <div className={'detail '+r.identity} key={r.id}>
        <b>{title(r.id)}</b><small>{r.roles.join(' + ')}{r.how && ' · '+(r.how === 'appeared' ? 'Appeared' : 'Mentioned')+' in Ch. '+event.at[0]}</small>
        <Tree event={event} changes={r.changes.filter((c) => !['roles','identity','temporary'].includes(c.field) || !event.emits?.some((x) => x.entity === r.id && x.set?.roles))} />
        {r.type !== 'term' && <button title="Local display preference for this entry throughout the story" onClick={() => hide(r.id)}>
          {hidden.has(r.id) ? 'Allow on graph' : 'Hide from graph'}</button>}
      </div>)}
      {event.entities?.some((id) => !group.some((r) => r.id === id)) &&
        <small>Also linked · {event.entities.filter((id) => !group.some((r) => r.id === id)).map((id) => byId[id]?.name).join(', ')}</small>}
    </section>}
  </article>;
}

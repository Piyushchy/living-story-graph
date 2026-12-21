import { presenceOf } from './presence.js';
import { AddAttribute, Earlier } from './Attribute.jsx';
import { config } from '../extension/config.js';
import Roles from './Roles.jsx';
import { uid, owner, cut } from './draft.js';
import Change from './Change.jsx';

export default function Participant({ story, chapter, editing, names, excluded, toggle, previous, types, before, first, entry, entries, d, set, fields }) {
  const { id, name, type } = entry;
  const options = [...new Set([...(d.changes.find((c) => c.entity === id && c.set?.roles)?.set.roles ?? before?.roles ?? [type]).flatMap((k) => config.fields[k] ?? []),...fields])];
  const add = (kind) => {
    if (!kind) return;
    if (kind === 'alias') return set({ ...d, aliases: [...d.aliases,{ id: uid(), entity:id, text:'' }] });
    const props = {
      fact: { entity:id, field:'', value:'' }, status:{ entity:id, set:{ state:'alive' } },
      located:{ entity:id, place:'' }, parent:{ child:id, parent:'' }, clone:{ child:id, of:'' },
      relation:{ from:id, tone:'neutral', to:'' }, link:{ entity:id, target:'', field:'', value:'' },
    };
    set({ ...d, changes:[...d.changes, { uid:uid(), kind:kind === 'link' ? 'fact' : kind, ...props[kind] }] });
  };
  const remove = () => set({ ...d,
    quests:d.quests.map(q => ({...q,issuer:q.issuer===id ? '' : q.issuer, people:q.people.filter(p => p!==id)})),
    ids:d.ids.filter((x) => x !== id), created:d.created.filter((x) => x.id !== id),
    changes:d.changes.filter((c) => [owner(c),c.parent,c.of,c.target,c.to,c.place].includes(id))
      .reduce((changes,c) => cut(changes,c.uid),d.changes),
    aliases:d.aliases.filter((a) => a.entity !== id), removed:[...d.removed,...d.aliases.filter((a) => a.entity === id).map((a) => a.id)] });
  return <section className="participant">
    <header><b>{names.get(id) ?? name}</b><small>{type}</small>
      <button type="button" onClick={remove} aria-label={'Remove '+id}>×</button></header>
    {(!first || first.id === editing) &&
      <label className="presence">In chapter {chapter}
        <select aria-label={'Presence of '+id} value={d.how[id] ?? presenceOf(first,id)}
          onChange={(e) => set({ ...d, how:{ ...d.how,[id]:e.target.value } })}>
          <option value="appeared">Appeared</option><option value="mentioned">Mentioned</option>
        </select>
      </label>}
    {type !== 'term' && <label className="localHide"><input type="checkbox" checked={excluded} onChange={toggle} /> Log only · hide this entry from the graph in this session</label>}
    <details><summary>Roles and visibility</summary><Roles {...{ types,before,entry,d,set }} /></details>
    <AddAttribute path={names.get(id)} {...{d,set,entry}} />
    {d.changes.filter((c) => owner(c) === id && !c.set?.roles && !c.parentUid).map((c) => <Change key={c.uid} {...{ c, d, set, entries, entry, names, story, path:names.get(id), fields:options }} />)}
    {d.aliases.filter((a) => a.entity === id).map((a) => <div className="change" key={a.id}>Display name
      <input aria-label="Display name" required value={a.text} onChange={(e) => set({ ...d, aliases:d.aliases.map((v) => v === a ? { ...v, text:e.target.value } : v) })} />
      <button type="button" onClick={() => set({ ...d, aliases:d.aliases.filter((v) => v !== a), removed:[...d.removed,a.id] })}>×</button></div>)}
    <Earlier {...{previous,d,set,entry}} />
    <select aria-label={'Add change for '+id} value="" onChange={(e) => add(e.target.value)}>
      <option value="">+ Connect or change</option>
      {Object.entries({ parent:'Inside / branch of', located:'Located at', relation:'Relationship', clone:'Clone of', status:'Status', alias:'Display name' })
        .map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select>
  </section>;
}

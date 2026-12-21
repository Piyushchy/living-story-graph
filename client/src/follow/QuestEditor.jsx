import { useMemo, useState } from 'react';
import { entityId } from '../lib/entityId.js';
import { questHistory,questsAt } from './quests.js';

export const newQuest=()=>({id:entityId(),title:'',issuer:'',people:[],status:'Active'});

export default function QuestEditor({d,set,names,story,at,issue}) {
  const [search,type]=useState('');
  const previous=useMemo(() => questsAt(questHistory(story.events),at,true),[story.events,at]);
  const q=search.trim().toLowerCase();
  const hits=q ? previous.filter(r => !d.quests.some(x => x.id===r.id) &&
    [r.title,names.get(r.issuer),...r.people.map(id => names.get(id))].join(' ').toLowerCase().includes(q)).slice(0,6) : [];
  function add(quest) {
    const {event,...data}=quest;
    set({...d,ids:[...new Set([...d.ids,...[data.issuer,...data.people].filter(Boolean)])],quests:[...d.quests,data]});
    type('');
  }
  return <section className="questEdit">
    <div className="change">
      <button type="button" onClick={() => add(newQuest())}>+ Issue quest</button>
      {!!previous.length && <input type="search" aria-label="Update a quest" placeholder="Find a quest to update…" value={search}
        onChange={e => type(e.target.value)} onKeyDown={e => { if(e.key==='Enter') e.preventDefault(); }} />}
    </div>
    {hits.map(r => <button type="button" key={r.id} onClick={() => add(r)}>Update {r.title} · {names.get(r.issuer)} · {r.event.at.join('.')}</button>)}
    {d.quests.map(r => {
      const patch=values => set({...d,quests:d.quests.map(x => x===r ? {...x,...values} : x)});
      return <fieldset key={r.id}>
        <legend>{previous.some(p => p.id===r.id) ? 'Quest update' : 'New quest'}</legend>
        <div className="change">
          <input required autoFocus={issue && r===d.quests.at(-1)} aria-label="Quest name" placeholder="Quest name" value={r.title} onChange={e => patch({title:e.target.value})} />
          <input required aria-label="Quest status" placeholder="Status" value={r.status} onChange={e => patch({status:e.target.value})} />
          <button type="button" onClick={() => set({...d,quests:d.quests.filter(x => x!==r)})}>Remove quest from event</button>
        </div>
        <div className="change">Issued by
          <select aria-label="Issued by" required value={r.issuer} onChange={e => patch({issuer:e.target.value,people:r.people.filter(id => id!==e.target.value)})}>
            <option value="">Choose a participant</option>
            {d.ids.map(id => <option key={id} value={id}>{names.get(id)}</option>)}
          </select>
          Assigned to
          {d.ids.filter(id => id!==r.issuer).map(id => <label key={id}>
            <input type="checkbox" checked={r.people.includes(id)} onChange={e => patch({people:e.target.checked ? [...r.people,id] : r.people.filter(x => x!==id)})} />{names.get(id)}
          </label>)}
        </div>
        {d.ids.length<2 && <p>Add the issuer and recipients in the participant search above.</p>}
        <div className="change">{['objective','progress','reward','deadline'].map(k =>
          <input key={k} aria-label={k} placeholder={k} value={r[k] ?? ''} onChange={e => patch({[k]:e.target.value})} />)}</div>
      </fieldset>;
    })}
  </section>;
}

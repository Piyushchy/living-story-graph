import {phase} from '../log/duration.js';
import {useState} from 'react';
import {cmp,label,tagged} from '@core';
import TileStyle from './TileStyle.jsx';

export default function FollowTile({pin,patch,s,quests,rows,jump,add}) {
  const filter=pin.filter ?? '';
  const [limit,more]=useState(6);
  const name=id => tagged(s.names.get(id)) || 'Removed entry';
  const event=pin.event && s.story.events.find(e => e.id===pin.event);
  const span=event?.until && s.spans.find(x => x.event.id===event.id);
  const fact=s.state.facts[pin.owner]?.[pin.field?.toLowerCase()];
  const matching=pin.kind==='quests' ? quests.filter(q =>
    (!pin.quest || q.id===pin.quest) && (pin.quest || !pin.owner || [q.issuer,...q.people].includes(pin.owner)) &&
    [q.title,q.status,name(q.issuer),...q.people.map(name)].join(' ').toLowerCase().includes(filter.trim().toLowerCase())) : [];
  const link=e => <button onClick={() => jump(e)}>Go to {label(e.at)}</button>;
  return <div className="followTile">
    <TileStyle {...{pin,patch}}>
      {pin.kind==='quests' && <>
        {matching.slice(0,limit).map(q => <article className="card" key={q.id}>
          <div className="source">{name(q.issuer)} → {q.people.map(name).join(' · ')}</div>
          <h3>{q.title}</h3>
          {!pin.quest && <button onClick={()=>add({kind:'quests',quest:q.id,owner:q.issuer,title:q.title})}>＋ Pin this quest</button>}　
          <span className="status">{q.status}</span>　{link(q.event)}
          {['objective','progress','reward','deadline'].map(k => q[k] && <p key={k}><b>{k[0].toUpperCase()+k.slice(1)}</b>　{q[k]}</p>)}
          <details><summary>Quest history</summary>
            {rows.filter(r => r.id===q.id && cmp(r.event.at,s.cursor)<=0).map(r =>
              <p key={r.event.id}>{link(r.event)}　{r.status} · {r.title} {r.progress}</p>)}
          </details>
        </article>)}
        {!matching.length && <p>{filter ? 'No matching quests' : 'No quests recorded for this tile'} at {label(s.cursor)}. {!filter && 'To issue one, edit an event and choose + Issue quest.'}</p>}
      </>}
      {pin.kind==='event' && <article className="card">{event ? <>
        <span className="status">{span ? phase(span,s.cursor)+' · '+span.title : cmp(event.at,s.cursor)>0 ? 'Ahead' : 'Event'}</span>　{link(event)}
        <h3>{event.text}</h3><p>{event.quote}</p>
        <div className="source">{event.entities?.map(name).join(' · ')}</div>
      </> : 'Event removed'}</article>}
      {pin.kind==='fact' && <article className="card">
        <div className="source">{name(pin.owner)} · {pin.field}</div>
        <h3>{fact?.value ?? 'Not recorded yet'}</h3>
        {fact && link(s.story.events.find(e => label(e.at)===label(fact.at)) ?? fact)}
      </article>}
    </TileStyle>
    {pin.kind==='quests' && !pin.quest && <div className="questFilter">
      <input type="search" aria-label="Filter quests" value={filter} placeholder="System, person, quest or status…" onChange={e => {patch({filter:e.target.value});more(6);}} />
      {matching.length>limit && <button onClick={() => more(limit+6)}>Show more</button>}
    </div>}
  </div>;
}

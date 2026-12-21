import {label} from '@core';
import {useState} from 'react';

export default function Ongoing({s,current,edit,jump,pin}) {
  const [more,expand]=useState(false);
  const items=s.ongoing;
  const broken=s.spans.filter(span => !span.valid);
  if (!items.length && !broken.length) return null;
  return <section className="ongoing" aria-label="Ongoing events">
    {broken.length>0 && <details>
      <summary>Choose a new end · {broken.length}</summary>
      {broken.map(({event}) => <button key={event.id} onClick={() => edit(event)}>
        Edit {label(event.at)} · {event.text}
      </button>)}
    </details>}
    <header>Ongoing · {items.length}
      {items.length>3 && <button onClick={() => expand(!more)}>{more ? 'Show less' : 'Show all'}</button>}
    </header>
    {items.slice(0,more ? items.length : 3).map(({event:e,title}) =>
      <div key={e.id}>
        <button className="origin" title="Go to start" onClick={() => jump(e)}>{label(e.at)}　{e.text}</button>
        <small>{title}</small>
        {current && current.id!==e.id && (e.until.event===current.id ?
          <button onClick={() => s.editEvent(e.id,{until:{open:true}})}>Keep going</button> :
          <button onClick={() => s.editEvent(e.id,{until:{event:current.id}})}>End here</button>)}
        <button onClick={() => edit(e)}>Edit</button>
        <button aria-label={'Pin '+e.text} onClick={() => pin({kind:'event',event:e.id,title:'Event '+label(e.at)})}>＋</button>
      </div>)}
  </section>;
}

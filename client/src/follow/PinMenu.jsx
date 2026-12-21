import {label,tagged} from '@core';
import {useState,useRef} from 'react';
export function PinMenu({s,pins,current,subject,restore}) {
  const {add,quests,closed,reopen,floating,dock}=pins;
  const dialog=useRef(null);
  const [kind,filter]=useState('');
  function done(){dialog.current.close();type('');filter('');}
  const [query,type]=useState('');
  const q=query.trim().toLowerCase();
  const name=id => tagged(s.names.get(id));
  function pin(data) {add(data);done();}
  const hits=[];
  if (q && kind!=='fact' && kind!=='quests') {
    for (const e of s.story.events) {
      if ((label(e.at)+' '+e.text).toLowerCase().includes(q)) hits.push({kind:'event',event:e.id,title:'Event '+label(e.at),desc:e.text});
      if (hits.length===4) break;
    }
  }
  if(q && (!kind || kind==='fact')){
    let n=0;
    outer: for (const [owner,fields] of Object.entries(s.state.facts)) for (const f of Object.values(fields)) {
      const title=name(owner)+' · '+f.field;
      if (title.toLowerCase().includes(q)) {hits.push({kind:'fact',owner,field:f.field,title});if (++n===5) break outer;}
    }
  }
  if(q && (!kind || kind==='quests')){
    for(const r of quests.filter(r => r.title.toLowerCase().includes(q)).slice(0,4))
      hits.push({kind:'quests',quest:r.id,owner:r.issuer,title:r.title,desc:name(r.issuer)});
  }
  return <div className="pinMenu">
    <button className="addTile" onClick={()=>dialog.current.showModal()}>＋ Add tile</button>
    <dialog ref={dialog} aria-label="Add tile" onCancel={done}>
      <header><strong>Add tile</strong><button onClick={done}>Cancel</button></header>
      <b>Tile templates</b>
      <button onClick={()=>pin({kind:'quests',title:'Quests'})}>Quest board · All systems</button>
      {subject && <button onClick={()=>pin({kind:'quests',owner:subject,title:name(subject)+' · Quests'})}>Quests for {name(subject)}</button>}
      {current && <button onClick={()=>pin({kind:'event',event:current.id,title:'Event '+label(current.at)})}>Pin event {label(current.at)} · {current.text}</button>}
      <b>Track one thing</b>
      <div className="kinds">{Object.entries({'':'All',event:'Event',fact:'Attribute',quests:'Quest'}).map(([id,text])=>
        <button key={id} aria-pressed={kind===id} onClick={()=>{filter(id);dialog.current.querySelector('input').focus();}}>{text}</button>)}</div>
      <input autoFocus type="search" aria-label="Find something to pin" value={query} placeholder="Search by event number, name or attribute…" onChange={e=>type(e.target.value)} />
      {hits.map((h,i)=><button key={i} onClick={()=>pin(h)}>{h.title}　{h.desc}</button>)}
      {q && !hits.length && <small>No matches at this position.</small>}
      {!!floating.length && <b>In separate windows</b>}
      {floating.map(p=><button key={p.id} onClick={()=>{dock(p.id);done();}}>Dock {p.title}</button>)}
      {(closed.length>0 || restore.length>0) && <b>Reopen closed tiles</b>}
      {restore.map(p=><button key={p.title} onClick={()=>{p.open();done();}}>Reopen {p.title}</button>)}
      {closed.map(p=><button key={p.id} onClick={()=>{reopen(p);done();}}>Reopen {p.title}</button>)}
    </dialog>
  </div>;
}

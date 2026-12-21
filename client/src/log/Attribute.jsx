import { useState } from 'react';
import { uid } from './draft.js';

// The root and each attribute have the same two outputs: another attribute or a reference.
export function AddAttribute({ d,set,entry,parent,path }) {
  const add = (link) => set({...d,changes:[...d.changes,{
    kind:'fact', entity:entry.id, uid:uid(), field:'', value:'',
    ...(parent && {parentUid:parent.uid}), ...(link && {target:''}),
  }]});
  return <span className="branch" role="group" aria-label={"Add under "+path}>
    <small>{path}</small>
    <button type="button" onClick={() => add(false)}>+ Attribute</button>
    <button type="button" onClick={() => add(true)}>+ Link</button>
  </span>;
}

// Reuse a prior node without reasserting its value in this event.
export function Earlier({ previous, d, set, entry }) {
  const [text,type] = useState('');
  if (!previous?.size) return null;
  const q = text.trim().toLowerCase();
  const hits = [];
  if (q) for (const p of previous.values()) {
    const title = p.field+' '+p.value+' · '+p.at.join('.');
    if (!d.changes.some((c) => c.uid === p.uid) && title.toLowerCase().includes(q)) hits.push([p,title]);
    if (hits.length === 6) break;
  }
  const attach = (prior,child) => {
    const parent = child ? prior : previous.get(prior.parentUid);
    const context = parent && !d.changes.some((c) => c.uid === parent.uid)
      ? [{...parent,context:true,parentUid:undefined}] : [];
    const fact={uid:uid(),entity:entry.id,kind:'fact',field:child ? '' : parent ? prior.leaf : prior.field,value:child ? '' : prior.value};
    if (parent) fact.parentUid=parent.uid;
    if (!child && prior.target) fact.target=prior.target;
    set({...d,changes:[...d.changes,...context,fact]});
    type('');
  };
  return <div className="entrySearch">
    <input type="search" aria-label={'Continue attribute of '+entry.id} value={text}
      placeholder="Find a past attribute by name, value or chapter…" onChange={(e) => type(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} />
    {hits.map(([p,title]) => <div className="change" key={p.uid}>{title}
      <button type="button" onClick={() => attach(p,false)}>Update value</button>
      <button type="button" onClick={() => attach(p,true)}>+ Attribute</button>
    </div>)}
  </div>;
}

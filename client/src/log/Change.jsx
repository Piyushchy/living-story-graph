import Contact from './Contact.jsx';
import EntrySearch from './EntrySearch.jsx';
import { config } from '../extension/config.js';
import { useState } from 'react';
import { AddAttribute } from './Attribute.jsx';
import { links } from './defaults.js';
import { cut } from './draft.js';

export default function Change({ c, d, set, entries, entry, names, fields, story, path, depth = 0 }) {
  const update = (patch) => set({ ...d, changes: d.changes.map((v) => v === c ? { ...c,...patch } : v) });
  const [title, endpoint] = links[c.kind] ?? [];
  const nested = c.kind === 'fact' && !Object.hasOwn(c, 'target');
  const branch = path+' › '+(c.field || 'New attribute');
  const children = d.changes.filter((v) => v.parentUid === c.uid);
  const [typing,focus] = useState(false);
  const query = (c.field ?? c.set?.state ?? '').trim().toLowerCase();
  const list = typing && query ? 'matches-'+c.uid : undefined;
  const matches = [];
  if (list) for (const option of c.kind === 'status' ? config.states : fields) {
    if (option.toLowerCase().includes(query)) matches.push(option);
    if (matches.length === 6) break;
  }
  const field = <input aria-label="Attribute" list={list} onBlur={() => focus(false)} onInput={() => focus(true)} required placeholder="Attribute" value={c.field ?? ''} onChange={(e) => update({ field: e.target.value })} />;
  return <div className={depth ? 'subchange' : ''}>
    {list && <datalist id={list}>{matches.map((v) => <option key={v}>{v}</option>)}</datalist>}
    <div className="change">
      {c.context ? <b>↳ {c.field} {c.value}</b> : c.kind === 'status' ? <><span>Status</span>
        <input aria-label="State" required list={list} onBlur={() => focus(false)} onInput={() => focus(true)} value={c.set.state ?? ''} onChange={(e) => update({ set: { ...c.set, state: e.target.value } })} /></>
        : nested ? <>{field}<input aria-label="Value" placeholder="Value (optional)" value={c.value} onChange={(e) => update({ value: e.target.value })} />
          </>
        : endpoint ? <>
          {c.kind === 'fact' ? field : <span>{title}</span>}
          {c.kind === 'relation' && <>
            <input aria-label="Relationship label" placeholder="Role" value={c.label ?? ''} onChange={(e) => update({ label: e.target.value })} />
            <select aria-label="Attitude" value={c.tone} onChange={(e) => update({ tone: e.target.value })}>
              {['neutral','friendly','hostile'].map((t) => <option key={t}>{t}</option>)}</select></>}
          {c[endpoint] ? <button type="button" onClick={() => update({[endpoint]:''})}>
            {names.get(c[endpoint])} · Change</button> :
            <EntrySearch target {...{story,entries,names,d}} omit={[entry.id]}
              pick={(next,id) => set({...next,changes:next.changes.map((v) => v === c ? {...c,[endpoint]:id} : v)})} />}
          </> : <span>{c.kind}</span>}
      <button type="button" aria-label="Remove change" onClick={() => set({ ...d, changes: cut(d.changes,c.uid) })}>×</button>
    </div>
    {c.kind === 'relation' && c.to && <Contact {...{c,names,update}} />}
    {c.kind === 'fact' && <AddAttribute {...{d,set,entry,parent:c,path:branch}} />}
    {children.map((v) =>
      <Change key={v.uid} {...{ c:v, d, set, entries, entry, names, fields, story, path:branch, depth:depth+1 }} />)}
  </div>;
}

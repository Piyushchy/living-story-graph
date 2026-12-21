import { useState } from 'react';

function* choices(menu, data, types, names) {
  if (menu === 'Who') for (const r of data.people.values()) yield [names.get(r.id)+' · '+r.roles.join(' + '),'id: '+r.id,r.names.join(' ')];
  if (menu === 'Type') for (const k of data.types) yield [types[k]?.name ?? k,'type: '+k];
  if (menu === 'Detail') for (const f of data.fields) yield [f,'field: '+f];
  if (menu === 'Presence') yield* [['Appeared','appeared'],['Mentioned','mentioned'],['First time','first'],
    ['Unidentified','identity: unknown'],['Scene only','identity: temporary']];
  return [];
}

export default function Filters({ query, change, story, data, names }) {
  const [menu, open] = useState('');
  const [text, type] = useState('');
  const [lo, from] = useState('1');
  const [hi, to] = useState(String(story.chapterList.length));
  const add = (stage) => { change([query.trim(),stage].filter(Boolean).join(' | ')); open(''); };
  const stages = query.split('|').map((x) => x.trim()).filter(Boolean);
  const options = text.trim() ? choices(menu,data,story.types,names) : [];
  const hits = [];
  for (const pair of options) {
    if ([pair[0],pair[2]].join(' ').toLowerCase().includes(text.trim().toLowerCase())) hits.push(pair);
    if (hits.length === 6) break;
  }
  return <>
    <div className="filters">{['Who','Type','Presence','Detail','Chapters'].map((k) =>
      <button key={k} aria-pressed={menu === k} onClick={() => { type(''); open(menu === k ? '' : k); }}>+ {k}</button>)}
      <button aria-pressed={query === 'type: term'} onClick={() => { change(query === 'type: term' ? '' : 'type: term'); open(''); }}>Terms A–Z</button>
      {query && <button onClick={() => { change(''); open(''); }}>Clear</button>}</div>
    {menu && <div className="choices" key={menu}>{menu === 'Chapters' ?
      <form onSubmit={(e) => { e.preventDefault(); add('range: ' + lo + '-' + hi); }}>
        From <input aria-label="From chapter" required type="number" min="1" value={lo} onChange={(e) => from(e.target.value)} />
        through <input aria-label="Through chapter" required type="number" min={lo} value={hi} onChange={(e) => to(e.target.value)} />
        <button>Apply range</button>
      </form> : <>
        <input autoFocus type="search" aria-label={'Find '+menu} value={text} placeholder={'Search '+menu.toLowerCase()+' within these events…'}
          onChange={(e) => type(e.target.value)} onKeyDown={(e) => {
            if (e.key === 'Enter' && hits.length) add(hits[0][1]);
            if (e.key === 'Escape') open('');
          }} />
        {hits.map(([name,value]) => <button key={value} onClick={() => add(value)}>{name}</button>)}
        {text.trim() && !hits.length && <small>No matches within these filters.</small>}
      </>}</div>}
    {!!stages.length && <div className="chips">{stages.map((stage,i) =>
      <button key={i} onClick={() => change(stages.filter((_,j) => i !== j).join(' | '))}>{stage.startsWith('id: ') ? names.get(stage.slice(4)) ?? stage : stage} ×</button>)}</div>}
  </>;
}

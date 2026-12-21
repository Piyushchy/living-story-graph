import { useState } from 'react';
import { createEntry } from './draft.js';

export default function EntrySearch({ story, entries, names, d, omit, pick, target=false }) {
  const [name,typeName] = useState('');
  const [type,choose] = useState('character');
  const q = name.trim().toLowerCase();
  const hits = [];
  if (q) {
    const aliases = new Set(story.aliases.filter((a) => a.text.toLowerCase().includes(q)).map((a) => a.entity));
    for (const e of entries) {
      if (omit.includes(e.id)) continue;
      if (aliases.has(e.id) || e.name.toLowerCase().includes(q) || names.get(e.id).toLowerCase().includes(q)) hits.push(e);
      if (hits.length === 6) break;
    }
  }
  const select = (next,id) => {
    pick(next.ids.includes(id) ? next : {...next,ids:[...next.ids,id]},id);
    typeName('');
  };
  const create = () => {
    const next = createEntry(story,d,name.trim(),type);
    select(next,next.ids.at(-1));
  };
  return <div className="entrySearch">
    <input type="search" aria-label={target ? 'Target' : 'Add participant'} autoComplete="off"
      placeholder="Find or create by name…" value={name} required={target}
      ref={(el) => el?.setCustomValidity(q ? 'Choose a match or create an entry.' : '')}
      onChange={(e) => typeName(e.target.value)} onKeyDown={(e) => {
        if (e.key === 'Escape') typeName('');
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (hits.length === 1) select(d,hits[0].id);
      }} />
    {q && <>
      {hits.map((e) => <button type="button" key={e.id} onClick={() => select(d,e.id)}>
        {names.get(e.id)} · {e.type}</button>)}
      <div className="change">
        <select aria-label="New entry type" value={type} onChange={(e) => choose(e.target.value)}>
          {Object.entries(story.types).filter(([k]) => k !== 'general').map(([k,t]) => <option key={k} value={k}>{t.name}</option>)}
        </select>
        <button type="button" onClick={create}>+ Create “{name.trim()}”</button>
      </div>
    </>}
  </div>;
}

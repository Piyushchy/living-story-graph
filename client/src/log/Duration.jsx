import {useState} from 'react';
import {cmp,label} from '@core';

export default function Duration({story,at,source,d,set}) {
  const [query,type]=useState('');
  const until=d.until;
  const mode=until?.open ? 'open' : until?.chapter != null ? 'chapter' : until?.event != null ? 'event' : 'once';
  const chapter=story.chapterList.find(c => c.id===until?.chapter);
  const endpoint=mode==='event' && story.events.find(e => e.id===until.event);
  const update=value => set({...d,until:value});
  const hits=[];
  const q=query.trim().toLowerCase();
  if (mode==='event' && q) for (const e of story.events) {
    if (e.id===source.id || cmp(e.at,at)<0 || e.meta) continue;
    if ((label(e.at)+' '+e.text).toLowerCase().includes(q)) hits.push(e);
    if (hits.length===6) break;
  }
  return <div className="duration">
    <label>Duration
      <select value={mode} onChange={e => {
        type('');
        update({once:null,open:{open:true},chapter:{chapter:story.chapterList[at[0]-1]?.id},event:{event:''}}[e.target.value]);
      }}>
        <option value="once">This moment only</option>
        <option value="open">Until I end it</option>
        <option value="chapter">Through a chapter</option>
        <option value="event">Through another event</option>
      </select>
    </label>
    {mode==='chapter' && <label>Last chapter
      <input type="number" min={at[0]} max={story.chapterList.length} required value={chapter?.no ?? ''}
        onChange={e => update({chapter:story.chapterList[Number(e.target.value)-1]?.id ?? ''})} />
      {chapter?.title}
    </label>}
    {mode==='event' && <div className="entrySearch">
      {endpoint && <span>Through {label(endpoint.at)} · {endpoint.text}</span>}
      <input type="search" aria-label="Find ending event" placeholder="Search by event number or title…" value={query}
        onChange={e => type(e.target.value)} onKeyDown={e => {if(e.key==='Enter') e.preventDefault();}} />
      {hits.map(e => <button type="button" key={e.id} onClick={() => {update({event:e.id});type('');}}>
        {label(e.at)} · {e.text}</button>)}
    </div>}
    {until && <small>Other events can happen while this one continues. Changes are applied once, at the start.</small>}
  </div>;
}

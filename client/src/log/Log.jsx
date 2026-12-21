import Ongoing from './Ongoing.jsx';
import Attributes from './Attributes.jsx';
import { describeEntries } from './names.js';
import { useMemo, useState, useDeferredValue, useEffect, useRef } from 'react';
import { label, displayName } from '@core';
import { pages } from './pages.js';
import { pipe } from './pipe.js';
import { indexRows } from './indexRows.js';
import Filters from './Filters.jsx';
import Editor from './Editor.jsx';
import EventRow from './EventRow.jsx';
import Paging from './Paging.jsx';
import './log.css';
import './focus.css';

export default function Log({ pin, s, history, source, subject, choose, current, jump, clear, hidden, hide, byId }) {
  const chapter = source.chapter ?? source.at[0];
  const [query, setQuery] = useState('');
  const [editing,setEditor] = useState(null);
  const edit=event=>setEditor(event ? {event} : null);
  const issue=event=>setEditor({event,issue:true});
  const [opened,open] = useState(null);
  const [start,seek] = useState(null);
  const [global,all] = useState(false);
  const [drill,narrow] = useState(null);
  const panel = useRef(null);
  const change = (value) => { setQuery(value); all(!!value); seek(null); narrow(null); open(null); };
  useEffect(() => {
    change(subject ? 'id: '+subject : '');
    panel.current?.scrollTo(0,0);
  },[subject]);
  useEffect(() => { if (!global) seek(null); }, [chapter,s.cursor,global]);
  useEffect(() => {
    if (source.quote) {
      change('');
      panel.current?.scrollTo(0,0);
      if (source.id) { seek(null); open(source.id); }
    }
  },[source.quote,source.id]);
  const stages = query.split('|');
  const selectedIds = stages.filter((part) => /^id: n-[0-9a-f]{32}$/.test(part.trim()));
  const text = selectedIds.length ? stages.filter((part) => !selectedIds.includes(part)).join('|').trimStart() : query;
  const deferred = useDeferredValue(query);
  const rows = useMemo(() => indexRows(s.story,history),[s.story.types,history]);
  const names = useMemo(() => describeEntries(s.story.entities.map((e) =>
    ({...e,name:s.names.get(e.id)?.name ?? e.name})),s.events),[s.names,s.events,s.story.entities]);
  const found = useMemo(() => deferred ? pipe(rows,deferred) : rows,[rows,deferred]);
  const facets = useMemo(() => pages(found),[found]);
  const scope = global ? drill : chapter;
  const data = useMemo(() => scope ? pages(facets.inChapter(scope)) : facets,[scope,facets]);
  const glossary = deferred.split('|').some((stage) => /^(type:\s*term$|term:)/i.test(stage.trim()));
  const terms = useMemo(() => glossary ? [...found].sort((a,b) =>
    a.name.localeCompare(b.name,undefined,{sensitivity:'base'})) : [],[glossary,found]);
  const grouped = !glossary && global && !drill && data.chapters.size > 8;
  const count = glossary ? terms.length : grouped ? data.chapters.size : data.count;
  const size = 6;
  const focus = !global ? data.positions.get(source.id ? label(source.at) : label(s.cursor)) : null;
  const offset = start != null && start < count ? start : Math.floor((focus ?? 0)/size)*size;
  useEffect(() => {
    if (editing || global || (source.quote && !source.id)) return;
    if (!opened && !source.id) { panel.current?.scrollTo(0,0); return; }
    const el = panel.current?.querySelector(opened ? 'article:has(.evidence)' : 'article.now');
    el?.scrollIntoView({block:'nearest'});
  },[offset,opened,editing,global,s.cursor,source.id]);
  const fields = useMemo(() => [...new Set(history.map((r) => r.field))],[history]);
  const close = (event) => {
    edit(null); clear();
    if (event) { change(''); jump(event); open(event.id); }
  };
  if (editing) return <div className="journal" key="editor"><Editor s={s} source={editing.event} issue={editing.issue} subject={subject}
    fields={fields} close={close} hidden={hidden} hide={hide} /></div>;
  return <div className="journal" ref={panel}>
    {!source.quote && !subject && !query && chapter===s.cursor[0] && <Ongoing {...{s,current,edit,jump,pin}} />}
    {subject && !source.quote && <Attributes pin={pin} {...{s,subject,current,choose,byId,jump,edit}} />}
    {source.quote && !source.id && <div className="selection">
      <b>Selected passage · Chapter {chapter}</b>
      <blockquote>{source.quote}</blockquote>
      <small>The highlighted words will be saved as the source. Give the event its own title.</small>
      <div><button onClick={clear}>Cancel</button> <button className="primary" onClick={() => edit(source)}>Link passage to new event</button></div>
    </div>}
    {(!source.quote || source.id) && <>
    <div className="find">
      <input type="search" aria-label="Search events" placeholder="Search all chapters…" value={text}
        onChange={(e) => change([...selectedIds.map((part) => part.trim()),e.target.value].filter(Boolean).join(' | '))} />
      <button onClick={() => edit({chapter,text:s.chapters[chapter] ?? '',start:s.chapters[chapter]?.length ?? 0,quote:''})}>+ Chapter note</button>
    </div>
    <Filters {...{ query,change,story:s.story,data:facets,names }} />
    </>}
    <div className="counts">
      <button aria-pressed={!global} onClick={() => { clear(); change(''); }}>Chapter {chapter}</button>
      <button aria-pressed={global} onClick={() => { all(true); narrow(null); seek(0); }}>All chapters</button>
      {drill && <button onClick={() => { narrow(null); seek(null); }}>‹ Chapter {drill} ×</button>}
      {data.count.toLocaleString()} {data.count === 1 ? "event" : "events"}{grouped && " · "+data.chapters.size.toLocaleString()+" chapters"}
      <Paging {...{ count,size,start:offset,move:(n) => { seek(n); open(null); panel.current.scrollTop=0; } }} />
    </div>
    {!count && <p>{query ? 'No matching events.' : 'Highlight a passage to link it, or add a chapter note.'}</p>}
    {glossary ? terms.slice(offset,offset+size).map((r) => <button key={r.event.id+r.id} className="chapterResult" onClick={() => { change(''); jump(r.event); open(r.event.id); }}><b>{r.name}</b><span>{r.changes.map((c) => c.value).join(' · ')}　{label(r.event.at)} ↗</span></button>) : grouped ? data.chapterList.slice(offset,offset+size).map((n) =>
      <button className="chapterResult" key={n} onClick={() => { narrow(n); seek(0); }}>
        Chapter {n}<span>{data.totals.get(n)} events ›</span>
      </button>) : data.page(offset,size).map((group) => {
        const {event} = group[0];
        return <EventRow pin={pin} key={event.id} {...{group,jump,edit,issue,hidden,hide,byId,names}}
          titleFor={(id) => byId[id] && displayName(byId[id],s.story.aliases,event.at)} current={label(event.at) === label(s.cursor)} open={opened === event.id}
          toggle={() => open(opened === event.id ? null : event.id)} />;
      })}
  </div>;
}

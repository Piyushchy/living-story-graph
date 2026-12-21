import { useState } from 'react';
import { label } from '@core';
import Picker from './Picker.jsx';
import { search } from './history.js';
import './notebook.css';

export default function Notebook({ history, s, source, subject, jump, advanced }) {
  const [query, setQuery] = useState(subject.split(' · ')[0]);
  const [editing, edit] = useState(true);
  const [saved, show] = useState(null);
  const results = search(history, query);
  const more = query && !query.includes('|') && results.length > 0
    ? [...new Set(results.filter((r) => r.names.includes(query.toLowerCase())).map((r) => r.field))] : [];
  const done = (event, who) => { show(event); setQuery(who); edit(false); };
  return <section className="book">
    <nav>
      <input type="search" aria-label="Search history" placeholder="Search all chapters · Lex | age" value={query}
        onChange={(e) => { setQuery(e.target.value); edit(false); show(null); }} />
      <button onClick={() => { edit(true); show(null); setQuery(''); }}>＋ Note</button>
      <button onClick={advanced}>Styles & visibility</button>
    </nav>
    {editing && <Picker {...{ history, s, source, subject, done }} />}
    {saved && <small>Recorded at {label(saved.at)} · Select another passage to continue.</small>}
    {more.length > 0 && <div className="presets">Filter by {more.slice(0, 8).map((field) =>
      <button key={field} onClick={() => setQuery(query + ' | ' + field)}>{field}</button>)}</div>}
    <div className="historyTitle">All chapters · {results.length} changes</div>
    {results.slice(0, 100).map(({ event, name, id, field, value, target }, i) =>
      <article key={i}>
        <button className="chapterJump" onClick={() => jump(event)}>Ch. {event.at[0]} ↗</button>
        <div><button title={id} onClick={() => setQuery(name + ' | ' + field)}>{name} · {field}</button>
          <strong> → {target ? <button onClick={() => setQuery(value)}>{value} ↗</button> : value}</strong>
          {event.quote && <p>{event.quote}</p>}
        </div>
      </article>)}
    {results.length > 100 && <p>Showing the first 100. Narrow the search by name or detail.</p>}
    {!results.length && <p>{query ? 'No matching changes. Try a shorter name or detail.' : 'Each note keeps the original words. Search by name, detail or passage.'}</p>}
    {!s.story.events.length && !s.story.chapterList.some((c) => c.text.trim()) && s.sync === 'offline' && <button onClick={() => s.startOver(true)}>Open the sample story</button>}
  </section>;
}

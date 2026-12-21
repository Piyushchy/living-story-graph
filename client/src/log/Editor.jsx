import Duration from './Duration.jsx';
import QuestEditor,{newQuest} from '../follow/QuestEditor.jsx';
import { firstLinks } from './presence.js';
import { describeEntries } from './names.js';
import EntrySearch from './EntrySearch.jsx';
import { useMemo } from 'react';
import { cmp, slotFor, fold, displayName } from '@core';
import { useState } from 'react';
import { draftOf, saveDraft } from './draft.js';
import Participant from './Participant.jsx';
import Sure from '../components/Sure.jsx';

export default function Editor({ s, source, issue, close, subject, fields, hidden, hide }) {
  const [d,set] = useState(() => {
    const draft = draftOf(s.story,source);
    if (issue) draft.quests=[...draft.quests,newQuest()];
    if (!source.id) draft.title = '';
    if (!source.id && subject) draft.ids.push(subject);
    return draft;
  });
  const [excluded,exclude] = useState(() => new Set(hidden));

  const [error,warn] = useState('');
  const entries = useMemo(() => [...s.story.entities,...d.created],[s.story.entities,d.created]);
  const at = useMemo(() => source.at ?? [source.chapter, slotFor(s.story.events,source.text,source.chapter,source.start)], [source,s.story.events]);
  const names = useMemo(() => describeEntries(entries.map((e) =>
    ({...e,name:displayName(e,s.story.aliases,at)})),s.events),[entries,s.events,s.story.aliases,at]);
  const prior = useMemo(() => fold(s.events,[at[0],at[1]-1]),[s.events,at]);
  const earlier = useMemo(() => {
    const byOwner = new Map();
    for (const c of s.events) {
      if (cmp(c.at,at) >= 0) break;
      if (c.kind !== 'fact') continue;
      if (!byOwner.has(c.entity)) byOwner.set(c.entity,new Map());
      const fact = c.uid ? c : {...c,uid:c.id};
      byOwner.get(c.entity).set(fact.uid,fact);
    }
    return byOwner;
  },[s.events,at]);
  const first = useMemo(() => firstLinks(s.story.events,at[0]),[s.story.events,at]);
  const save = (e) => {
    e.preventDefault();
    try {
      const title = d.title.trim() || d.ids.map((id) => names.get(id)).filter(Boolean).join(', ');
      const result = saveDraft(s.story,source,{...d,title});
      s.saveNote(result);
      for (const id of d.ids) if (hidden.has(id) !== excluded.has(id)) hide(id);
      close(result.event);
    }
    catch (err) { warn(err.message); }
  };
  return <form className="eventEdit" onSubmit={save}>
    <header><button type="button" onClick={() => close()}>‹ Log</button>
      <b>{source.id ? 'Edit event' : 'New event'} · Ch. {source.at?.[0] ?? source.chapter}</b>
      <button className="primary" disabled={!d.ids.length}>Save event</button></header>
    {source.quote ? <div className="selection"><b>{source.id ? 'Linked passage' : 'Passage to link'}</b>
      <blockquote>{source.quote}</blockquote></div> : <p>Chapter note · No passage selected</p>}
    <label className="titleLabel" htmlFor="entryTitle">Event title in the log</label>
    <input id="entryTitle" aria-label="Event title" placeholder="What happened? Leave blank to use the names below." value={d.title ?? ''} onChange={(e) => set({ ...d,title:e.target.value })} />
    <Duration story={s.story} {...{at,source,d,set}} />
    {d.ids.length > 0 && <div className="previewRow"><small>Log preview</small>
      <b>{at.join('.')}　{d.title.trim() || d.ids.map((id) => names.get(id)).join(', ')}</b>
      <small>{d.ids.map((id) => names.get(id)).join(' · ')}</small></div>}
    <div className="addWho">
      <b>+ Add people, places or things</b>
      <EntrySearch {...{entries,names,d}} story={s.story} omit={d.ids} pick={(next) => set(next)} />
    </div>
    <QuestEditor {...{d,set,names,at,issue}} story={s.story} />
    {d.ids.map((id) => {
      const entry = entries.find((e) => e.id === id);
      return entry && <Participant excluded={excluded.has(id)} toggle={() => {
        const next = new Set(excluded);
        if (next.has(id)) next.delete(id); else next.add(id);
        exclude(next);
      }} previous={earlier.get(id)} names={names} types={s.story.types} before={prior.status[id]} story={s.story} chapter={at[0]} first={first.get(id)} editing={source.id} key={id} {...{ d,set,entry,entries,fields }} />;
    })}
    {error && <p role="alert">{error}</p>}
    {source.id && <Sure type="button" ask="Delete entire event?" onYes={() => { s.deleteNote(source); close(); }}>Delete event</Sure>}
  </form>;
}

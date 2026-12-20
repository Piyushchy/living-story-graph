import { useEffect, useMemo, useRef, useState } from 'react';
import { prepare, positions, stepEvent, stepChapter, fold, focusEvents, focusIds, focusTouched, buildGraph, setVis, listVis, foldAway, labels, addLink, moveChapter, removeChapter, eventsUsing, addField, newId, addType, typeUsers, reanchor } from '@core';
import { loadStory, fetchStory, chaptersOf, keepStory, forgetStory, sampleStory, blankStory, hasSaved } from '../data/story.js';
import { api, later, cancel, serial } from '../data/api.js';
import { cssKey } from '../style/varsCss.js';
import { rid } from '../lib/rid.js';

// pure: the story with one style variable set (value === null removes it)
function withVar(s, type, scope, key, value) {
  const t = s.types[type];
  const k = cssKey(key);
  if (!t || !k) return s;
  const vars = { ...t.vars, [scope]: { ...t.vars[scope] } };
  if (value === null) delete vars[scope][k]; else vars[scope][k] = value;
  return { ...s, types: { ...s.types, [type]: { ...t, vars } } };
}

// Where is the cursor's chapter after the chapters were renumbered? Follow it by id.
function followChapter(before, after, cursor) {
  const id = before.find((c) => c.no === cursor[0])?.id;
  const now = after.find((c) => c.id === id);
  return now ? [now.no, cursor[1]] : [Math.min(cursor[0], after.length) || 1, 1];
}

export function useStory() {
  const [story, setStory] = useState(loadStory);
  const [sync, setSync] = useState('offline'); // 'offline' (no server) | 'server' | 'error' (last save failed)
  const [cursor, setCursor] = useState([1, 1]);
  const [mode, setMode] = useState('event'); // 'event' | 'chapter'. Changing it never moves the cursor.
  const [expanded, setExpanded] = useState(() => new Set());
  const [saved, setSaved] = useState(hasSaved); // offline edits are kept in this browser
  const latest = useRef(story); // the newest story, even between renders: actions that run twice in one click read this
  latest.current = story; // a story that arrived another way (server, reset) is the newest too
  const syncRef = useRef(sync);
  syncRef.current = sync;

  // use the server's story when there is one; otherwise stay on what we have
  useEffect(() => {
    fetchStory().then((s) => { if (s) { setStory(s); setSync('server'); } });
  }, []);

  const events = useMemo(() => prepare(story.events), [story.events]);
  const pos = useMemo(() => positions(events), [events]);
  const chapters = useMemo(() => chaptersOf(story), [story.chapterList]);

  const view = useMemo(() => {
    const { entities, types, aliases } = story;
    const state = fold(events, cursor);
    const focused = focusEvents(events, cursor, mode);
    const focus = focusIds(focused, state);
    const graph = buildGraph({ state, entities, types, aliases, cursor, focus, focused, expanded, touched: focusTouched(events, focused) });
    // names for every entity, disposable ones too (the graph only labels what it can show)
    const names = labels({ entities, aliases, state, cursor });
    return { state, focused, graph, names, vis: listVis(state, entities, types) };
  }, [events, cursor, mode, expanded, story]);

  // every change goes through commit: new story in memory, and kept in the browser while offline
  const commit = (next) => {
    latest.current = next;
    setStory(next);
    if (syncRef.current !== 'offline') return;
    later('keep', () => { keepStory(next); setSaved(true); }, 250);
  };
  // start again from a blank page, or from the finished sample story (offline: forget what this browser kept)
  const startOver = (sample = false) => { cancel('keep'); forgetStory(); setSaved(false); setStory(sample ? sampleStory() : blankStory()); setCursor([1, 1]); setExpanded(new Set()); };

  // write to the server, if there is one (in order)
  const save = (method, path, body) => serial(async () => {
    if (syncRef.current === 'offline') return;
    setSync((await api(method, path, body)).ok ? 'server' : 'error');
  });

  const go = (c) => { setCursor(c); setExpanded(new Set()); }; // expanded chains collapse again on every move
  const step = (dir) => go((mode === 'event' ? stepEvent : stepChapter)(pos, cursor, dir));
  const expand = (ids) => setExpanded((s) => new Set([...s, ...ids]));
  // close one opened node (and what was opened under it), or everything
  const trees = [view.state.parentOf, view.state.cloneOf];
  const collapse = (ids) => setExpanded((s) => ids.reduce((acc, id) => foldAway(acc, id, trees), s));
  const collapseAll = () => setExpanded(new Set());

  const pin = (id, vis) => {
    const next = setVis(story.events, cursor, id, vis);
    const ev = next[next.length - 1]; // setVis appends its event last
    commit({ ...story, events: next });
    save('PUT', `/events/${encodeURIComponent(ev.id)}`, ev);
  };

  const setVar = (type, scope, key, value) => {
    const next = withVar(story, type, scope, key, value);
    if (next === story) return;
    commit(next);
    later(`type:${type}`, () => save('PUT', `/types/${type}`, next.types[type]));
  };

  // ---- chapters ----
  const list = story.chapterList;
  const addChapters = (parts) => {
    const added = parts.map((p, i) => ({ id: rid('c-'), no: list.length + i + 1, title: p.title, text: p.text }));
    commit({ ...story, chapterList: [...list, ...added] });
    for (const c of added) save('POST', '/chapters', { id: c.id, title: c.title, text: c.text });
    return added;
  };

  // typing in a chapter: links inside the edited words follow them (see reanchor)
  const editChapter = (id, patch) => {
    const ch = list.find((c) => c.id === id);
    if (!ch) return;
    const next = { ...ch, ...patch };
    const moved = patch.text === undefined ? [] : reanchor(story.events, ch.no, ch.text, next.text);
    const byId = new Map(moved.map((e) => [e.id, e]));
    commit({ ...story, chapterList: list.map((c) => (c.id === id ? next : c)), events: byId.size ? story.events.map((e) => byId.get(e.id) ?? e) : story.events });
    later(`chapter:${id}`, () => save('PUT', `/chapters/${id}`, { title: next.title, text: next.text }));
    for (const e of moved) later(`event:${e.id}`, () => save('PUT', `/events/${encodeURIComponent(e.id)}`, e));
  };

  // move / remove renumber events and aliases too, using the same pure functions as the server
  const rewrite = (r, call) => {
    const chapterList = [...r.chapters].sort((a, b) => a.no - b.no);
    commit({ ...story, chapterList, events: r.events, aliases: r.aliases });
    setCursor(followChapter(list, chapterList, cursor));
    setExpanded(new Set());
    save(...call);
  };
  const moveChap = (id, to) => {
    const ch = list.find((c) => c.id === id);
    if (!ch || to < 1 || to > list.length) return;
    rewrite(moveChapter({ chapters: list, events: story.events, aliases: story.aliases }, ch.no, to), ['POST', `/chapters/${id}/move`, { to }]);
  };
  const removeChap = (id) => {
    cancel(`chapter:${id}`);
    const ch = list.find((c) => c.id === id);
    if (ch) story.events.filter((e) => e.at?.[0] === ch.no).forEach((e) => cancel(`event:${e.id}`));
    if (ch) rewrite(removeChapter({ chapters: list, events: story.events, aliases: story.aliases }, ch.no), ['DELETE', `/chapters/${id}`]);
  };

  // ---- links made in the reader ----
  const link = (draft) => {
    const r = addLink({ story, chapterText: chapters[draft.chapter] ?? '', draft });
    commit(r.story);
    save('POST', '/batch', { put: r.put });
    go(r.event.at);
    return r.event;
  };
  const unlink = (id) => {
    cancel(`event:${id}`);
    commit({ ...story, events: story.events.filter((e) => e.id !== id) });
    save('DELETE', `/events/${encodeURIComponent(id)}`);
  };

  // ---- editing what already exists ----
  const editEntity = (id, next) => {
    commit({ ...story, entities: story.entities.map((e) => (e.id === id ? next : e)) });
    later(`entity:${id}`, () => save('PUT', `/entities/${encodeURIComponent(id)}`, next));
  };
  // refused (returns the reason) while events still use the entity; its aliases go with it
  const deleteEntity = (id) => {
    const used = eventsUsing(story.events, id);
    if (used.length) return `used by ${used.length} event${used.length > 1 ? 's' : ''}: delete or change those first`;
    cancel(`entity:${id}`);
    story.aliases.filter((a) => a.entity === id).forEach((a) => cancel(`alias:${a.id}`));
    commit({ ...story, entities: story.entities.filter((e) => e.id !== id), aliases: story.aliases.filter((a) => a.entity !== id) });
    save('DELETE', `/entities/${encodeURIComponent(id)}`);
    return null;
  };
  const putAlias = (a) => {
    const exists = story.aliases.some((x) => x.id === a.id);
    commit({ ...story, aliases: exists ? story.aliases.map((x) => (x.id === a.id ? a : x)) : [...story.aliases, a] });
    later(`alias:${a.id}`, () => save('PUT', `/aliases/${encodeURIComponent(a.id)}`, a));
  };
  const newAlias = (entity, text, from) => putAlias({ id: newId(story.aliases, 'a'), entity, text, from });
  const removeAlias = (id) => {
    cancel(`alias:${id}`);
    commit({ ...story, aliases: story.aliases.filter((a) => a.id !== id) });
    save('DELETE', `/aliases/${encodeURIComponent(id)}`);
  };
  const editEvent = (id, patch) => {
    const ev = story.events.find((e) => e.id === id);
    if (!ev) return;
    const next = { ...ev, ...patch };
    commit({ ...story, events: story.events.map((e) => (e.id === id ? next : e)) });
    later(`event:${id}`, () => save('PUT', `/events/${encodeURIComponent(id)}`, next));
  };
  const addTypeField = (typeId, label) => {
    const t = addField(story.types, typeId, label);
    if (!t) return;
    commit({ ...story, types: { ...story.types, [typeId]: t } });
    save('PUT', `/types/${typeId}`, t);
  };

  // ---- the line inspector: change one event as a whole, create entities on the way ----
  const putEvent = (doc) => {
    const st = latest.current;
    commit({ ...st, events: st.events.map((e) => (e.id === doc.id ? doc : e)) });
    later(`event:${doc.id}`, () => save('PUT', `/events/${encodeURIComponent(doc.id)}`, doc));
  };
  const makeEntity = ({ name, type, disposable }) => {
    const st = latest.current;
    const entity = { id: newId(st.entities, name), type, name: name.trim(), ...(disposable && { flags: ['disposable'] }) };
    commit({ ...st, entities: [...st.entities, entity] });
    save('PUT', `/entities/${encodeURIComponent(entity.id)}`, entity);
    return entity.id;
  };
  const entityFor = (pick) => pick.id ?? makeEntity(pick.new); // a picker's answer -> an id

  // ---- types (alien...) ----
  const newType = (name, base, vars) => {
    const r = addType(story.types, { name, base, vars });
    if (!r) return null;
    commit({ ...story, types: { ...story.types, [r.id]: r.type } });
    save('PUT', `/types/${r.id}`, r.type);
    return r.id;
  };
  // refused (returns the reason) while entities or other types still use it
  const removeType = (id) => {
    const users = typeUsers(story.types, story.entities, id);
    if (users.length) return `still used by ${users.length}: ${users.slice(0, 4).join(', ')}`;
    cancel(`type:${id}`);
    const { [id]: _gone, ...rest } = story.types;
    commit({ ...story, types: rest });
    save('DELETE', `/types/${id}`);
    return null;
  };

  return { story, chapters, sync, saved, startOver, events, cursor, mode, setMode, step, go, expand, collapse, collapseAll, openCount: expanded.size, pin, setVar, addChapters, editChapter, moveChap, removeChap, link, unlink, editEntity, deleteEntity, putAlias, newAlias, removeAlias, editEvent, addTypeField, newType, removeType, putEvent, makeEntity, entityFor, ...view };
}

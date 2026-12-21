import {PinMenu} from './follow/PinMenu.jsx';
import {usePins} from './follow/usePins.jsx';
import {eventLinks} from './follow/quests.js';
import LineStyles, { useLineStyles } from './components/LineStyles.jsx';
import { scopeGraph } from './graph/scope.js';
import { config } from './extension/config.js';
import { useMemo, useState } from 'react';
import { label, lineAt, quoteAt } from '@core';
import { useStory } from './state/useStory.js';
import { varsCss } from './style/varsCss.js';
import Tiles from './layout/Tiles.jsx';
import Log from './log/Log.jsx';
import { history, project } from './notebook/history.js';
import './notebook/notebook.css';
import { withPins,visibleLayout } from './layout/layout.js';
import GraphCanvas from './components/GraphCanvas.jsx';
import Controls from './components/Controls.jsx';
import Sure from './components/Sure.jsx';
import Write from './components/Write.jsx';
import EmptyCard from './components/inspector/EmptyCard.jsx';
import EntityCard from './components/inspector/EntityCard.jsx';

export default function App() {
  const s = useStory();
  const [tools, setTools] = useState(false);
  const [chapter, setChapter] = useState(1);
  const [destination, jumpTo] = useState(null);
  const changes = useMemo(() => history(s.story), [s.story.events, s.story.entities, s.story.aliases]);
  const [scene, setScene] = useState(false);
  const [hidden,setHidden] = useState(new Set());
  const hide = (id) => setHidden((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const projection = useMemo(() => scopeGraph(eventLinks(project(s.graph, changes, s.cursor),s.focused,s.events,s.ongoing),scene,hidden,s.state.vis,s.state.facts),
    [s.graph, changes, s.cursor, scene, hidden,s.state.facts]);
  const [selected, setSelected] = useState(null);
  const [sel, setSel] = useState(null); // caret / selection in the text: { chapter, start, end }
  const choose = (id) => { setSelected(id); setSel(null); };
  const select = (selection) => {
    if (selection) {
      setSelected(null);
      const {chapter,start,end} = selection;
      const linked = lineAt(s.events, chapter, s.chapters[chapter] ?? '',start,end);
      if (linked && label(linked.at) !== label(s.cursor)) s.go(linked.at);
    }
    setSel(selection);
  };

  const byId = useMemo(() => Object.fromEntries(s.story.entities.map((e) => [e.id, e])), [s.story.entities]);
  const lines = useLineStyles();
  const css = varsCss(s.story.types)+'\n'+lines.css;
  const host = s.focused.at(-1);
  const current = host && s.story.events.find((event) => event.id === host.id);
  // what the reader's pickers need: every entity (disposable too), their aliases, names with hints, prepared events
  const ctx = { entities: s.story.entities, aliases: s.story.aliases, types: s.story.types, names: s.names, events: s.events };

  // what the selection is: a line that is already linked, or new words to link
  const text = sel ? s.chapters[sel.chapter] ?? '' : '';
  const line = sel ? lineAt(s.events, sel.chapter, text, sel.start, sel.end) : null;
  const fresh = sel && !line && sel.end > sel.start ? quoteAt(text, sel.start, sel.end) : null;
  const clear = () => { setSel(null); document.querySelector('.hl-input')?.blur(); };
  const graph = (
    <div className="stage">
      <GraphCanvas graph={projection} types={s.story.types} css={css} selected={selected} onSelect={choose} onExpand={s.expand} onCollapse={s.collapse} />
      <div className="graphBar">
        <select aria-label="Graph scope" value={scene ? 'scene' : 'story'} onChange={(e) => setScene(e.target.value === 'scene')}>
          <option value="scene">In this scene + pinned</option>
          <option value="story">Story so far</option>
        </select>
        {!!hidden.size && <button onClick={() => setHidden(new Set())}>Restore {hidden.size} hidden</button>}
      </div>
      <div className="caption">
        {s.mode === 'event' ? (current ? <><b>{label(current.at)}</b> {current.text}</> : 'Before the story') : <>Chapter {s.cursor[0] || '–'} so far</>}
        <small>{projection.nodes.length} on the graph · highlighted = in this {s.mode}</small>
      </div>
      {s.openCount > 0 && <button className="float" onClick={s.collapseAll}>Collapse all</button>}
      <div className="gaps">{projection.links.filter((l) => l.hidden.length).map((l) =>
        <button key={l.edge + l.child} onClick={() => s.expand(l.hidden)}>
          {byId[l.parent]?.name ?? 'Outer places'} ··· {l.hidden.length} hidden ··· {byId[l.child].name}　＋
        </button>)}</div>
    </div>
  );

  const number = sel?.chapter ?? chapter;
  const body = s.chapters[number] ?? '';
  const source = s.story.events.find((e) => e.id === line?.id) ??
    { chapter: number, text: body, start: fresh?.start ?? body.length, quote: fresh?.quote ?? '' };
  const subject = byId[selected] ? selected : '';
  const jump = (event) => { setSel(null); setSelected(null); s.go(event.at); jumpTo({ ...event }); };
  const pins=usePins(s,jump);
  const [closed,close]=useState([]);
  const panes = {
    notes: {
      title: 'Event log',
      node: <Log pin={pins.add} {...{clear,hidden,hide,byId}}
        s={s} choose={choose} current={current} source={source} subject={subject} history={changes} jump={jump} />,
    },
    text: {
      title: 'Text',
      node: <Write draft={fresh} destination={destination} onChapter={setChapter} chapterList={s.story.chapterList} events={s.events} focused={s.focused} cursor={s.cursor} chosen={line?.id} story={s} onSel={select} />,
    },
    graph: { title: 'Graph', node: graph },
    inspector: {
      title: 'Appearance & visibility',
      node: <div className="inspect"><LineStyles {...lines} />{byId[selected] ?
        <EntityCard entity={byId[selected]} ctx={ctx} s={s} cursor={s.cursor} onClose={() => choose(null)} /> :
        <EmptyCard ctx={ctx} s={s} onOpen={choose} />}</div>,
    },
  };

  const base={text:panes.text,graph:panes.graph,notes:tools ? panes.inspector : panes.notes};
  const visible={...pins.panes};
  const restore=[];
  const open=id=>close(closed.filter(x=>x!==id));
  for(const [id,pane] of Object.entries(base)) {
    if(closed.includes(id)) restore.push({title:pane.title,open:()=>open(id)});
    else visible[id]={...pane,remove:()=>close([...closed,id])};
  }
  const layout=visibleLayout(withPins(Object.keys(pins.panes)),closed);
  return (
    <div className="app">
      {pins.detached}
      <style>{css}</style>
      <header className="bar">
        <h1>{config.title}</h1>
        <PinMenu s={s} pins={pins} restore={restore} {...{subject,current}} />
        {pins.blocked && <small role="alert">Allow pop-ups to open a tile in its own window.</small>}
        {pins.error && <small>Tile settings last until reload</small>}
        <button onClick={() => {open("notes");setTools(!tools);}}>{tools ? '← Event log' : "Edit icons · isolated CSS"}</button>
        <Controls mode={s.mode} setMode={s.setMode} atEnd={s.atEnd} step={(dir) => { clear(); setSelected(null); s.step(dir); }} cursor={s.cursor} />
        <span className={`sync ${s.sync}`} data-testid="sync" title="Where changes to visibility and style are saved">
          {s.storageError ? 'Save failed · browser storage unavailable or full' : { server: '● Saved to server', error: '⚠ Save failed', offline: '○ Kept in this browser' }[s.sync]}
        </span>
        {s.sync === 'offline' && (s.saved || (import.meta.env.VITE_DEMO_AT && s.story.events.length)) && <Sure className="reset" ask="Erase this story?" onYes={() => s.startOver(false)} title="Forget the story kept in this browser and begin on a blank page">Start over</Sure>}
      </header>
      <div className="workspace">{layout ? <Tiles key={String(tools)} layout={layout} panes={visible} /> :
        <button onClick={()=>close([])}>Restore text, graph and event log</button>}</div>

    </div>
  );
}

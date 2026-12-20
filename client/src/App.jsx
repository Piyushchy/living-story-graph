import { useMemo, useState } from 'react';
import { displayName, label, lineAt, quoteAt, tagged } from '@core';
import { useStory } from './state/useStory.js';
import { varsCss } from './style/varsCss.js';
import Tiles from './layout/Tiles.jsx';
import { LAYOUT } from './layout/layout.js';
import GraphCanvas from './components/GraphCanvas.jsx';
import Controls from './components/Controls.jsx';
import Timeline from './components/Timeline.jsx';
import Write from './components/Write.jsx';
import Composer from './components/Composer.jsx';
import VisManager from './components/VisManager.jsx';
import StyleEditor from './components/StyleEditor.jsx';
import Info from './components/Info.jsx';

const TABS = ['Info', 'Visibility', 'Style'];

export default function App() {
  const s = useStory();
  const [tab, setTab] = useState('Info');
  const [selected, setSelected] = useState(null);
  const [sel, setSel] = useState(null); // caret / selection in the text: { chapter, start, end }

  const byId = useMemo(() => Object.fromEntries(s.story.entities.map((e) => [e.id, e])), [s.story.entities]);
  // name at that point in the story, plus a hint when another entity shares the name
  const nameAt = (id, at) => {
    const name = byId[id] ? displayName(byId[id], s.story.aliases, at) : id;
    return tagged({ name, hint: s.graph.labels.get(id)?.hint });
  };
  const place = s.state.locatedAt[selected];
  const css = varsCss(s.story.types);
  const node = s.graph.nodes.find((n) => n.id === selected);
  const current = s.focused.filter((e) => label(e.at) === label(s.cursor)).pop();
  // what the reader's pickers need: every entity (disposable too), their aliases, names with hints, prepared events
  const ctx = { entities: s.story.entities, aliases: s.story.aliases, types: s.story.types, names: s.names, events: s.events };

  // what the selection is: a line that is already linked, or new words to link
  const text = sel ? s.chapters[sel.chapter] ?? '' : '';
  const line = sel ? lineAt(s.events, sel.chapter, text, sel.start, sel.end) : null;
  const fresh = sel && !line && sel.end > sel.start ? quoteAt(text, sel.start, sel.end) : null;
  const link = (draft) => { const ev = s.link(draft); setSel(null); return ev; };

  const graph = (
    <div className="stage">
      <GraphCanvas graph={s.graph} types={s.story.types} css={css} selected={selected} onSelect={setSelected} onExpand={s.expand} onCollapse={s.collapse} />
      <div className="caption">
        {s.mode === 'event' ? (current ? <><b>{label(current.at)}</b> {current.text}</> : 'Before the story') : <>Chapter {s.cursor[0] || '–'} so far</>}
        <small>{s.graph.nodes.length} on the graph · highlighted = in this {s.mode}</small>
      </div>
      {s.openCount > 0 && <button className="float" onClick={s.collapseAll}>Collapse all</button>}
      <div className="hint">drag to move · scroll to zoom · click ⋯ or +n to open, − to close</div>
    </div>
  );

  const details = (
    <>
      <nav className="tabs">{TABS.map((t) => <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</nav>
      <div className="pane">
        {tab === 'Info' && <Info entity={byId[selected]} ctx={ctx} aliases={s.story.aliases} cursor={s.cursor} onPick={setSelected} edit={{ entity: s.editEntity, alias: s.putAlias, newAlias: s.newAlias, removeAlias: s.removeAlias, field: s.addTypeField, remove: s.deleteEntity }} types={s.story.types} name={node?.name ?? byId[selected]?.name} hint={s.graph.labels.get(selected)?.hint} status={node?.status} place={place && nameAt(place, s.cursor)} />}
        {tab === 'Visibility' && <VisManager rows={s.vis.map((r) => ({ ...r, name: tagged(s.graph.labels.get(r.id) ?? r) }))} cursorLabel={label(s.cursor)} onSet={s.pin} />}
        {tab === 'Style' && <StyleEditor types={s.story.types} setVar={s.setVar} newType={s.newType} removeType={s.removeType} />}
      </div>
    </>
  );

  const panes = {
    text: {
      title: 'Text',
      node: (
        <>
          <Write chapterList={s.story.chapterList} events={s.events} focused={s.focused} cursor={s.cursor} chosen={line?.id} story={s} onSel={setSel} />
          {fresh && <Composer key={`${sel.chapter}:${fresh.start}`} sel={{ chapter: sel.chapter, ...fresh }} text={text} ctx={ctx} onCommit={link} onCancel={() => setSel(null)} />}
        </>
      ),
    },
    graph: { title: 'Graph', node: graph },
    inspector: { title: 'Details', node: details },
    events: { title: 'Events', node: <div className="pane"><Timeline events={s.events} cursor={s.cursor} mode={s.mode} go={s.go} nameAt={nameAt} onDelete={s.unlink} onEdit={s.editEvent} /></div> },
  };

  return (
    <div className="app">
      <style>{css}</style>
      <header className="bar">
        <h1>Living Story Graph</h1>
        <Controls mode={s.mode} setMode={s.setMode} step={s.step} cursor={s.cursor} />
        <span className={`sync ${s.sync}`} data-testid="sync" title="Where changes to visibility and style are saved">
          {{ server: '● Saved to server', error: '⚠ Save failed', offline: '○ Offline demo' }[s.sync]}
        </span>
        {s.sync === 'offline' && s.saved && <button className="reset" onClick={s.resetDemo} title="Forget the edits kept in this browser and go back to the sample story">Reset demo data</button>}
      </header>
      <div className="workspace"><Tiles layout={LAYOUT} panes={panes} /></div>
    </div>
  );
}

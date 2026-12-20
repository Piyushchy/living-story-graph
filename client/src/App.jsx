import { useMemo, useState } from 'react';
import { displayName, label, lineAt, quoteAt, tagged } from '@core';
import { useStory } from './state/useStory.js';
import { varsCss } from './style/varsCss.js';
import Tiles from './layout/Tiles.jsx';
import { LAYOUT } from './layout/layout.js';
import GraphCanvas from './components/GraphCanvas.jsx';
import Controls from './components/Controls.jsx';
import Timeline from './components/Timeline.jsx';
import Sure from './components/Sure.jsx';
import Write from './components/Write.jsx';
import Inspector from './components/inspector/Inspector.jsx';

export default function App() {
  const s = useStory();
  const [selected, setSelected] = useState(null);
  const [sel, setSel] = useState(null); // caret / selection in the text: { chapter, start, end }
  const [on, setOn] = useState('text'); // what was chosen last: 'text' or 'graph'; the inspector shows that
  const choose = (id) => { setSelected(id); setOn('graph'); };
  const select = (v) => { setSel(v); if (v) setOn('text'); };

  const byId = useMemo(() => Object.fromEntries(s.story.entities.map((e) => [e.id, e])), [s.story.entities]);
  // name at that point in the story, plus a hint when another entity shares the name
  const nameAt = (id, at) => {
    const name = byId[id] ? displayName(byId[id], s.story.aliases, at) : id;
    return tagged({ name, hint: s.graph.labels.get(id)?.hint });
  };
  const css = varsCss(s.story.types);
  const current = s.focused.filter((e) => label(e.at) === label(s.cursor)).pop();
  // what the reader's pickers need: every entity (disposable too), their aliases, names with hints, prepared events
  const ctx = { entities: s.story.entities, aliases: s.story.aliases, types: s.story.types, names: s.names, events: s.events };

  // what the selection is: a line that is already linked, or new words to link
  const text = sel ? s.chapters[sel.chapter] ?? '' : '';
  const line = sel ? lineAt(s.events, sel.chapter, text, sel.start, sel.end) : null;
  const fresh = sel && !line && sel.end > sel.start ? quoteAt(text, sel.start, sel.end) : null;
  // after linking, the caret sits in the new line, so its card shows what was just made
  const link = (draft) => { const ev = s.link(draft); setSel({ chapter: draft.chapter, start: draft.start, end: draft.start }); return ev; };

  const graph = (
    <div className="stage">
      <GraphCanvas graph={s.graph} types={s.story.types} css={css} selected={selected} onSelect={choose} onExpand={s.expand} onCollapse={s.collapse} />
      <div className="caption">
        {s.mode === 'event' ? (current ? <><b>{label(current.at)}</b> {current.text}</> : 'Before the story') : <>Chapter {s.cursor[0] || '–'} so far</>}
        <small>{s.graph.nodes.length} on the graph · highlighted = in this {s.mode}</small>
      </div>
      {s.openCount > 0 && <button className="float" onClick={s.collapseAll}>Collapse all</button>}
      <div className="hint">drag to move · scroll to zoom · click ⋯ or +n to open, − to close</div>
    </div>
  );

  const panes = {
    text: {
      title: 'Text',
      node: <Write chapterList={s.story.chapterList} events={s.events} focused={s.focused} cursor={s.cursor} chosen={line?.id} story={s} onSel={select} />,
    },
    graph: { title: 'Graph', node: graph },
    inspector: {
      title: 'Details',
      node: <Inspector on={on} fresh={fresh} line={line} entityId={selected} text={text} sel={sel} ctx={ctx} s={s} onOpen={choose}
        onClose={() => { setSelected(null); setOn('text'); }} onCommit={link} onCancel={() => setSel(null)} />,
    },
    events: { title: 'Events', node: <div className="pane"><Timeline events={s.events} cursor={s.cursor} mode={s.mode} go={s.go} nameAt={nameAt} onDelete={s.unlink} onEdit={s.editEvent} /></div> },
  };

  return (
    <div className="app">
      <style>{css}</style>
      <header className="bar">
        <h1>Living Story Graph</h1>
        <Controls mode={s.mode} setMode={s.setMode} step={s.step} cursor={s.cursor} />
        <span className={`sync ${s.sync}`} data-testid="sync" title="Where changes to visibility and style are saved">
          {{ server: '● Saved to server', error: '⚠ Save failed', offline: '○ Kept in this browser' }[s.sync]}
        </span>
        {s.sync === 'offline' && s.saved && <Sure className="reset" ask="Erase this story?" onYes={() => s.startOver(false)} title="Forget the story kept in this browser and begin on a blank page">Start over</Sure>}
      </header>
      <div className="workspace"><Tiles layout={LAYOUT} panes={panes} /></div>
    </div>
  );
}

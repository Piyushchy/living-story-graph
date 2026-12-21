import { useEffect, useMemo, useState } from 'react';
import { cmp, isPrimary } from '@core';
import HighlightArea from './HighlightArea.jsx';
import ChapterStrip from './ChapterStrip.jsx';
import Import from './Import.jsx';

// The text tile: chapters on top, the chapter itself below. You write straight into it; lines that
// are already linked are marked, and wherever the caret or selection is is reported upward (onSel).
export default function Write({ draft, destination, onChapter, chapterList, events, focused, cursor, chosen, story, onSel }) {
  const [pick, setPick] = useState(null); // a chapter chosen by hand; null = follow the cursor
  const [importing, setImporting] = useState(false);
  const chapter = chapterList.some((c) => c.no === pick) ? pick : cursor[0] || chapterList[0]?.no || 1;
  const open = chapterList.find((c) => c.no === chapter);

  useEffect(() => { setPick(null); }, [cursor[0]]);
  useEffect(() => { onSel(null); onChapter(chapter); }, [chapter]);
  useEffect(() => {
    if (destination) setPick(destination.at[0]);
  }, [destination]);

  const items = useMemo(() => {
    const live = new Set(focused.map((e) => e.id));
    return events
      .filter((e) => isPrimary(e) && e.quote && e.at[0] === chapter)
      .map((e) => ({ quote: e.quote, at: e.at, current: !draft && cmp(e.at, cursor) === 0, active: live.has(e.id), chosen: e.id === chosen }));
  }, [events, focused, cursor, chapter, chosen, draft]);

  const eventCount = events.filter((e) => isPrimary(e) && e.at[0] === chapter).length;
  const add = (parts) => { story.addChapters(parts); setImporting(false); };

  if (!chapterList.length || importing) {
    return (
      <div className="write">
        {!chapterList.length && !importing && <p className="welcome">Start writing, or paste your novel.</p>}
        <Import onAdd={add} onCancel={chapterList.length ? () => setImporting(false) : null} />
        {!chapterList.length && <button type="button" className="go" onClick={() => story.addChapters([{ title: 'Chapter 1', text: '' }])}>Start with a blank chapter</button>}
      </div>
    );
  }
  return (
    <div className="write">
      <ChapterStrip list={chapterList} current={chapter} eventCount={eventCount} onPick={setPick}
        onRename={(id, title) => story.editChapter(id, { title })} onMove={story.moveChap}
        onRemove={story.removeChap}
        onAdd={() => { const [c] = story.addChapters([{ title: `Chapter ${chapterList.length + 1}`, text: '' }]); setPick(c.no); }}
        onImport={() => setImporting(true)} />
      <div className="legend">{draft ? 'Selected for linking · not saved yet' : 'Highlight words to create an event · Click an underline to view its event'}</div>
      <div className="scroller">
        <HighlightArea destination={destination?.at[0] === chapter ? destination : null} key={open.id} text={open.text} items={draft ? [...items, { quote:draft.quote, draft:true }] : items} placeholder="Write here. Select any words to link them."
          onText={(text) => story.editChapter(open.id, { text })}
          onCaret={({ start, end }) => onSel({ chapter, start, end })} />
      </div>
    </div>
  );
}

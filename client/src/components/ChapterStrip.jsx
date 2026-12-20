import Sure from './Sure.jsx';

// The chapters as tabs. The open one can be renamed, moved and deleted right here.
export default function ChapterStrip({ list, current, eventCount, onPick, onRename, onMove, onRemove, onAdd, onImport }) {
  const open = list.find((c) => c.no === current);
  return (
    <div className="strip">
      <nav className="chips" aria-label="Chapters">
        {list.map((c) => <button key={c.id} type="button" className={c.no === current ? 'on' : ''} onClick={() => onPick(c.no)} title={c.title}>{c.no}. {c.title}</button>)}
        <button type="button" className="add" onClick={onAdd} aria-label="New chapter" title="New chapter">＋</button>
        <button type="button" className="add" onClick={onImport} title="Paste a whole novel">Import…</button>
      </nav>
      {open && (
        <div className="line chapterbar">
          <input value={open.title} onChange={(e) => onRename(open.id, e.target.value)} aria-label="Chapter title" />
          <button type="button" disabled={open.no === 1} onClick={() => onMove(open.id, open.no - 1)} aria-label="Move chapter earlier" title="Move earlier">←</button>
          <button type="button" disabled={open.no === list.length} onClick={() => onMove(open.id, open.no + 1)} aria-label="Move chapter later" title="Move later">→</button>
          <Sure ask={eventCount ? `Delete + ${eventCount} link${eventCount > 1 ? "s" : ""}?` : 'Delete?'} aria-label="Delete chapter" onYes={() => onRemove(open.id)}>Delete</Sure>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { isPrimary, splitNovel } from '@core';
import Sure from './Sure.jsx';

const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);

// Paste a whole novel (or a markdown file): it is split at headings into chapters you can
// rename, edit, reorder and delete. Moving or deleting carries the events along (see lsg-reader(7)).
export default function Chapters({ list, events, onAdd, onEdit, onMove, onRemove, onRead }) {
  const [src, setSrc] = useState('');
  const [drafts, setDrafts] = useState([]);
  const [open, setOpen] = useState(null); // id of the chapter whose text is being edited
  useEffect(() => { setDrafts(src.trim() ? splitNovel(src) : []); }, [src]);

  const load = (file) => file?.text().then(setSrc);
  const add = () => { onAdd(drafts); setSrc(''); };
  const count = (no) => events.filter((e) => isPrimary(e) && e.at[0] === no).length;

  return (
    <div className="chapters">
      <section className="import">
        <textarea value={src} onChange={(e) => setSrc(e.target.value)} rows={5} placeholder="Paste a chapter or a whole novel (markdown). Headings like “# Title” or “Chapter 3” start a new chapter." aria-label="Paste novel" />
        <label className="file">…or open a .md / .txt file <input type="file" accept=".md,.markdown,.txt,text/*" onChange={(e) => load(e.target.files[0])} /></label>
        {drafts.length > 0 && (
          <div className="preview" data-testid="preview">
            {drafts.map((d, i) => (
              <div key={i} className="line">
                <input value={d.title} onChange={(e) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} aria-label={`Title of new chapter ${i + 1}`} />
                <span className="muted">{words(d.text)} words</span>
              </div>
            ))}
            <button type="button" className="go" onClick={add}>Add {drafts.length === 1 ? 'chapter' : `${drafts.length} chapters`}</button>
          </div>
        )}
      </section>

      <div className="list">
        {list.map((c, i) => (
          <div key={c.id} className="chrow" data-testid="chapter">
            <div className="line">
              <span className="n">{c.no}</span>
              <input value={c.title} onChange={(e) => onEdit(c.id, { title: e.target.value })} aria-label={`Title of chapter ${c.no}`} />
              <button type="button" disabled={i === 0} onClick={() => onMove(c.id, c.no - 1)} aria-label={`Move chapter ${c.no} up`}>↑</button>
              <button type="button" disabled={i === list.length - 1} onClick={() => onMove(c.id, c.no + 1)} aria-label={`Move chapter ${c.no} down`}>↓</button>
            </div>
            <div className="line sub">
              <span className="muted">{words(c.text)} words · {count(c.no)} events</span>
              <button type="button" onClick={() => onRead(c.no)}>Read</button>
              <button type="button" className={open === c.id ? 'on' : ''} onClick={() => setOpen(open === c.id ? null : c.id)}>Edit text</button>
              <Sure ask={count(c.no) ? `Delete + ${count(c.no)} events?` : 'Delete?'} onYes={() => onRemove(c.id)} aria-label={`Delete chapter ${c.no}`}>Delete</Sure>
            </div>
            {open === c.id && <textarea value={c.text} rows={12} onChange={(e) => onEdit(c.id, { text: e.target.value })} aria-label={`Text of chapter ${c.no}`} />}
          </div>
        ))}
        {!list.length && <p className="muted">No chapters yet.</p>}
      </div>
    </div>
  );
}

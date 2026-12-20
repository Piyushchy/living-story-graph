import { useEffect, useState } from 'react';
import { splitNovel } from '@core';

// A novel can be thousands of chapters: titles are editable for the first few, the rest keep their headings.
const SHOWN = 50;
const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);

// Paste a whole novel (or open a markdown file); it is split at headings, you can rename the
// pieces before adding them as chapters.
export default function Import({ onAdd, onCancel }) {
  const [src, setSrc] = useState('');
  const [drafts, setDrafts] = useState([]);
  useEffect(() => { setDrafts(src.trim() ? splitNovel(src) : []); }, [src]);
  const add = () => { onAdd(drafts); setSrc(''); };

  return (
    <section className="import" aria-label="Import a novel">
      <textarea value={src} onChange={(e) => setSrc(e.target.value)} rows={6} autoFocus aria-label="Paste novel"
        placeholder="Paste your novel or a chapter here. A line like “# Title” or “Chapter 3” starts a new chapter." />
      <label className="file">…or open a .md / .txt file <input type="file" accept=".md,.markdown,.txt,text/*" onChange={(e) => e.target.files[0]?.text().then(setSrc)} /></label>
      {drafts.length > 0 && (
        <div className="preview" data-testid="preview">
          {drafts.slice(0, SHOWN).map((d, i) => (
            <div key={i} className="line">
              <input value={d.title} onChange={(e) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} aria-label={`Title of new chapter ${i + 1}`} />
              <span className="muted">{words(d.text)} words</span>
            </div>
          ))}
          {drafts.length > SHOWN && <p className="muted">…and {drafts.length - SHOWN} more chapters, titled from their headings (rename them after adding).</p>}
          <button type="button" className="go" onClick={add}>Add {drafts.length === 1 ? 'chapter' : `${drafts.length} chapters`}</button>
        </div>
      )}
      {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
    </section>
  );
}

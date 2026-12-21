import { useState } from 'react';
import { cmp, slotFor } from '@core';
import { key, option, record } from './record.js';

const blank = (who = '') => ({ who, field: '', value: '', link: false });
const presets = ['Age', 'Form', 'Definition', 'Part of', 'Member of', 'Relationship', 'Status'];

export default function Changes({ s, source, subject, history, done }) {
  const [rows, set] = useState([blank(subject)]);
  const [error, warn] = useState('');
  const fields = [...new Set([...history.map((r) => r.field), ...presets])];
  const at = source.at ?? [source.chapter, slotFor(s.story.events, source.text, source.chapter, source.start)];
  const update = (i, patch) => set(rows.map((r, j) => {
    if (i === j) return { ...r, ...patch };
    if (r.input === i) return { ...r, who: patch.link === false ? '' : patch.value ?? r.who };
    return r;
  }));
  const remove = (i) => set(rows.filter((_, j) => i !== j).map((r) => ({
    ...r, input: r.input === i ? undefined : r.input > i ? r.input - 1 : r.input,
  })));
  const last = rows.at(-1);
  const save = (e) => {
    e.preventDefault();
    try {
      const result = record(s.story, source, rows);
      s.saveNote(result);
      done(result.event, rows[0].who.split(' · ')[0]);
    } catch (err) { warn(err.message); }
  };
  return <form onSubmit={save}>
    <div className="evidence"><strong>Ch. {at[0]}</strong>
      <span>{source.quote ? '“' + source.quote + '”' : 'Highlight a passage to cite it, or save a chapter note.'}</span>
    </div>
    {rows.length === 1 && !rows[0].field && <div className="presets">
      Start with {['Definition', 'Form', 'Part of', 'Relationship'].map((field) =>
        <button key={field} type="button" onClick={() => update(0, { field, link: ['Part of', 'Relationship'].includes(field) })}>{field}</button>)}
    </div>}
    <datalist id="subjects">{s.story.entities.map((e) => <option key={e.id} value={option(e)} />)}</datalist>
    <datalist id="properties">{fields.map((f) => <option key={f}>{f}</option>)}</datalist>
    {rows.map((r, i) => {
      const prior = history.findLast((h) => cmp(h.event.at, at) < (source.id ? 1 : 0)
        && (key(h.name) === key(r.who) || option({ name: h.name, id: h.id }) === r.who) && key(h.field) === key(r.field));
      const input = (name, placeholder, list) => <input required list={list} aria-label={placeholder} placeholder={placeholder}
        value={r[name]} onChange={(e) => update(i, { [name]: e.target.value, ...(name === 'who' && { input: undefined }) })} />;
      return <div key={i}>
        <div className="wire">
          <label>About{input('who', 'Name or term', 'subjects')}</label>
          <label>What changes?{input('field', 'Any detail', 'properties')}</label>
          <label><select aria-label="Value type" value={r.link ? 'link' : 'text'} onChange={(e) => update(i, { link: e.target.value === 'link' })}>
            <option value="text">Value</option><option value="link">Link to entry</option>
          </select>{input('value', r.link ? 'Another entry' : 'New value', r.link ? 'subjects' : undefined)}</label>
          {rows.length > 1 && <button type="button" aria-label="Remove change" onClick={() => remove(i)}>×</button>}
        </div>
        {prior && <small>Previously {prior.value} · Ch. {prior.event.at[0]}</small>}
      </div>;
    })}
    <footer>
      <button type="button" onClick={() => set([...rows, blank(last.who)])}>+ Another detail</button>
      {last.link && last.value && <button type="button" onClick={() => set([...rows, { ...blank(last.value), input: rows.length - 1 }])}>Continue from {last.value} →</button>}
      <button className="saveNote" disabled={rows.some((r) => !r.who.trim() || !r.field.trim() || !r.value.trim())}>Save note</button>
    </footer>
    {error && <p role="alert">{error}</p>}
  </form>;
}

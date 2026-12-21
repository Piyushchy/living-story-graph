import { useState } from 'react';
import { templates, rowsFor } from './templates.js';
import { record, option } from './record.js';

const prompts = { Character: 'Role', Organization: 'Branch of', Item: 'Purpose', Term: 'Definition',
  Status: 'Status', Name: 'Display name', Event: 'What happened', Relationship: 'Relationship' };

export default function TemplateForm({ kind, subject, source, s, done }) {
  const [name, rename] = useState(subject);
  const [fields, set] = useState([[prompts[kind], '']]);
  const [tone, change] = useState('neutral');
  const [chain, places] = useState(['']);
  const [error, warn] = useState('');
  const place = kind === 'Location';
  const single = ['Name', 'Status', 'Relationship'].includes(kind);
  const save = (e) => {
    e.preventDefault();
    try {
      const rows = rowsFor(kind, name, fields, tone, chain, name);
      const result = record(s.story, source, rows);
      s.saveNote(result);
      done(result.event, (name || chain.at(-1)).split(' · ')[0]);
    } catch (err) { warn(err.message); }
  };
  const update = (i, pair) => set(fields.map((f, j) => j === i ? pair : f));
  return <form className="scene" onSubmit={save}>
    <datalist id="entries">{s.story.entities.map((e) => <option key={e.id} value={option(e)} />)}</datalist>
    <datalist id="traits">{['Age','Gender','Personality','Role','Form','Branch of','Purpose','Definition'].map((f) => <option key={f}>{f}</option>)}</datalist>
    {place && <>
      <b>From the broadest place to the most specific</b>
      <div className="path">{chain.map((v,i) => <span key={i}>{i > 0 && ' › '}
        <input required list="entries" aria-label={'Place ' + (i+1)} placeholder={['Earth','City','Park'][i] || 'Smaller place'} value={v}
          onChange={(e) => places(chain.map((p,j) => i === j ? e.target.value : p))} /></span>)}
        <button type="button" onClick={() => places([...chain,''])}>+ Inside</button>
        {chain.length > 1 && <button type="button" onClick={() => places(chain.slice(0,-1))}>Remove last</button>}
      </div></>}
    <label>{place ? 'Who is here? (optional)' : kind === 'Name' ? 'Known as' : 'About'}
      <input required={!place} list="entries" aria-label="Subject" placeholder={place ? 'Person or thing' : kind + ' name'} value={name} onChange={(e) => rename(e.target.value)} />
    </label>
    {!place && fields.map(([field, value],i) => <div className="pair" key={i}>
      {kind === 'Relationship' && <select aria-label="Attitude" value={tone} onChange={(e) => change(e.target.value)}>
        {['friendly','neutral','hostile'].map((v) => <option key={v}>{v}</option>)}</select>}
      {single && kind !== 'Relationship' ? <b>{field}</b> :
        <input required list="traits" aria-label="Detail" placeholder="Any detail" value={field} onChange={(e) => update(i,[e.target.value,value])} />}
      <input required aria-label="Answer" list={kind === 'Relationship' || field === 'Branch of' ? 'entries' : undefined}
        placeholder={kind === 'Relationship' ? 'To whom?' : 'Write here…'} value={value} onChange={(e) => update(i,[field,e.target.value])} />
      {i > 0 && <button type="button" onClick={() => set(fields.filter((_,j) => j !== i))}>×</button>}
    </div>)}
    <footer>{!single && !place && <button type="button" onClick={() => set([...fields,['','']])}>+ Add detail</button>}
      <button className="saveNote">Save {kind.toLowerCase()}</button></footer>
    {error && <p role="alert">{error}</p>}
  </form>;
}

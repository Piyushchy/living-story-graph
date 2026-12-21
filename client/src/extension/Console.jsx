import { useRef, useState } from 'react';
import { loadStory } from '../data/story.js';
import { history } from '../notebook/history.js';
import { indexRows } from '../log/indexRows.js';
import { pipe } from '../log/pipe.js';
import { install } from './config.js';

const help = 'help     search <filters>     author     load (choose a template JSON file)';
export default function Console({ open }) {
  const [out,print] = useState(help);
  const picker = useRef(null);
  function run(e) {
    e.preventDefault();
    const input = e.target.elements.cmd;
    const cmd = input.value.trim();
    input.value = '';
    if (cmd === 'author') return open();
    if (cmd === 'load') return picker.current.click();
    if (!cmd.startsWith('search')) return print(help);
    const story = loadStory();
    const rows = pipe(indexRows(story,history(story)),cmd.slice(6));
    print(rows.length+' matches\n'+rows.slice(0,50).map((r) =>
      [r.event.at.join('.'), r.id, r.how, r.event.text].join('  ')).join('\n'));
  }
  return <main style={{padding:24,fontFamily:'monospace'}}>
    <pre style={{whiteSpace:'pre-wrap'}}>{out}</pre>
    <form onSubmit={run}>$ <input name="cmd" aria-label="Command" autoFocus style={{width:'85%',border:0}} /></form>
    <input hidden ref={picker} type="file" accept=".json" onChange={async (e) => {
      const file=e.target.files[0];
      if (!file) return;
      e.target.value='';
      try { install(JSON.parse(await file.text())); open(); } catch (err) { print(err.message); }
    }} />
  </main>;
}

import { useState } from 'react';
import { safeValue } from '../style/varsCss.js';

// The selector stays outside the editable region so a paste cannot target another type.
export default function StyleSource({ selector, vars, apply }) {
  const [draft, setDraft] = useState(null);
  const [error, warn] = useState('');
  const source = Object.entries(vars).map(([key, value]) => `--${key}: ${value};`).join('\n');
  const save = () => {
    const next = {};
    for (const part of draft.split(';').filter((s) => s.trim())) {
      const match = /^--([a-z0-9-]+)\s*:\s*(.+)$/.exec(part.trim());
      if (!match || !safeValue(match[2])) return warn('Use one variable per declaration, like --size: 16;');
      next[match[1]] = match[2];
    }
    apply(next);
    setDraft(null);
    warn('');
  };
  return (
    <details>
      <summary>Edit CSS variables directly</summary>
      <code>{selector} {'{'}</code>
      <textarea aria-label="CSS overrides" rows={5} style={{ width: '100%' }} placeholder="--fill: #7965ef;"
        value={draft ?? source} onChange={(e) => setDraft(e.target.value)} />
      <code>{'}'}</code>{' '}
      <button disabled={draft === null} onClick={save}>Apply CSS</button>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}

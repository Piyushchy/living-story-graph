import { useEffect, useState } from 'react';
import { label, parsePos } from '@core';

// A story position typed as "1.8". Commits on blur / Enter; an invalid entry snaps back.
// An empty entry means "none" when allowEmpty (an alias with no end).
export default function PosInput({ value, onCommit, allowEmpty = false, ...rest }) {
  const shown = value ? label(value) : '';
  const [text, setText] = useState(shown);
  useEffect(() => setText(shown), [shown]);
  const done = () => {
    const pos = parsePos(text);
    if (pos) return onCommit(pos);
    if (allowEmpty && !text.trim()) return onCommit(undefined);
    return setText(shown);
  };
  return <input {...rest} size={4} value={text} onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />;
}

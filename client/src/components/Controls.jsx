import { useState, useEffect } from 'react';
import { label } from '@core';

// Mode toggle + step buttons. The toggle never moves the cursor; only the arrows do.
export default function Controls({ mode, setMode, step, cursor, atEnd }) {
  const [playing,play] = useState(false);
  useEffect(() => {
    if (!playing) return;
    if (atEnd) { play(false); return; }
    const timer = setTimeout(() => step(1),2500);
    const pause = (e) => { if (!e.target.closest('[data-play]')) play(false); };
    document.addEventListener('pointerdown',pause,{once:true});
    document.addEventListener('keydown',pause,{once:true});
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown',pause);
      document.removeEventListener('keydown',pause);
    };
  },[playing,cursor,mode,atEnd]);
  const advance = (dir) => { play(false); step(dir); };
  const at = cursor[0] ? label(cursor) : 'start';
  return (
    <>
      <div className="seg" role="group" aria-label="Step mode">
        <button className={mode === 'event' ? 'on' : ''} onClick={() => setMode('event')}>Event-wise</button>
        <button className={mode === 'chapter' ? 'on' : ''} onClick={() => setMode('chapter')}>Chapter-wise</button>
      </div>
      <div>
        <button aria-label="Back" onClick={() => advance(-1)}>◀ Back</button>{' '}
        <button data-play="" disabled={atEnd} onClick={() => play(!playing)}>{playing ? 'Pause' : 'Play'}</button>{' '}
        <button aria-label="Forward" onClick={() => advance(1)}>Forward ▶</button>
      </div>
      <span className="pos" data-testid="pos">
        {mode === 'event' ? `Event ${at}` : `Chapter ${cursor[0] || '–'} · at ${at}`}
      </span>
    </>
  );
}

import { label } from '@core';

// Mode toggle + step buttons. The toggle never moves the cursor; only the arrows do.
export default function Controls({ mode, setMode, step, cursor }) {
  const at = cursor[0] ? label(cursor) : 'start';
  return (
    <>
      <div className="seg" role="group" aria-label="Step mode">
        <button className={mode === 'event' ? 'on' : ''} onClick={() => setMode('event')}>Event-wise</button>
        <button className={mode === 'chapter' ? 'on' : ''} onClick={() => setMode('chapter')}>Chapter-wise</button>
      </div>
      <div>
        <button aria-label="Back" onClick={() => step(-1)}>◀ Back</button>{' '}
        <button aria-label="Forward" onClick={() => step(1)}>Forward ▶</button>
      </div>
      <span className="pos" data-testid="pos">
        {mode === 'event' ? `Event ${at}` : `Chapter ${cursor[0] || '–'} · at ${at}`}
      </span>
    </>
  );
}

// Visibility manager. 'pin' = always on the graph, 'auto' = only when the current
// event/chapter touches it (or you expand it). A change applies from the current
// position onwards, so a place that matters now can be let go of later.
export default function VisManager({ rows, cursorLabel, onSet }) {
  return (
    <div>
      <p className="muted">Changes apply from <b>{cursorLabel}</b> onwards. Disposable entities never reach the graph.</p>
      <div className="list">
        {rows.map((r) => (
          <div key={r.id} className="line">
            <span>{r.name}</span>
            <span className="tag">{r.type}</span>
            {r.disposable ? (
              <span className="tag">disposable</span>
            ) : (
              <button onClick={() => onSet(r.id, r.vis === 'pin' ? 'auto' : 'pin')} aria-label={`Toggle ${r.name}`}>
                {r.vis === 'pin' ? '📌 pinned' : 'auto'}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

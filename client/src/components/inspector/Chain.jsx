import { Fragment } from 'react';

// "Tom in the kitchen in the house": things joined by "in", read left to right. Each "in ✕" cuts
// just that join (the two things stay in the line). `path` comes from core's chains().
export default function Chain({ path, nm, onCut, onOpen }) {
  const nodes = [path[0].from, ...path.map((p) => p.to)];
  return (
    <div className="chain" role="group" aria-label="In">
      {nodes.map((id, k) => (
        <Fragment key={`${id}:${k}`}>
          {k > 0 && <button type="button" className="pipe" title="Cut this link" aria-label={`Cut: ${nm(path[k - 1].from)} in ${nm(id)}`} onClick={() => onCut(path[k - 1].i)}>in ✕</button>}
          <button type="button" className="linkbtn" onClick={() => onOpen(id)}>{nm(id)}</button>
        </Fragment>
      ))}
    </div>
  );
}

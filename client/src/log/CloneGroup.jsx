import {tagged} from '@core';

export default function CloneGroup({s,id,choose}) {
  const family=s.families.get(id);
  if (!family) return null;
  const name=key => tagged(s.names.get(key));
  return <div className="cloneGroup" aria-label="Clone family">
    <b>Shared origin · {name(family.root)}</b>
    <div>{family.ids.map(member => {
      const parent=s.state.cloneOf[member];
      const place=name(s.state.locatedAt[member]);
      return <button key={member} aria-pressed={member===id} onClick={() => choose(member)}>
        <small>{parent ? 'Clone of '+name(parent) : 'Original'}</small>
        <strong>{name(member)}</strong>
        <span>{place || 'Location unknown'}</span>
      </button>;
    })}</div>
  </div>;
}

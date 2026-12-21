// A template supplies prompts. The event still stores independent changes.
export const templates = {
  Character: ['●', '#b5a2ff', 'Age, role, traits', 'character'],
  Location: ['■', '#68d5e9', 'Places within places', 'location'],
  Relationship: ['↔', '#ff978f', 'People and attitude', 'character'],
  Organization: ['⬢', '#ed97c0', 'Groups and branches', 'organization'],
  Item: ['◆', '#ffc875', 'Objects and owners', 'item'],
  Term: ['✦', '#83d6c1', 'Meaning and context', 'term'],
  Status: ['◐', '#a6d882', 'A change of state', 'character'],
  Name: ['Aa', '#cbc0fc', 'Reveal an alias', 'character'],
  Event: ['⚡', '#ffd293', 'What happened', 'entry'],
  Custom: ['+', '#dadbe4', 'Any field or link', 'entry'],
};

export function rowsFor(kind, name, values, tone, chain, occupant) {
  const type = templates[kind][3];
  if (kind === 'Location') {
    const places = chain.map((v) => v.trim());
    const rows = places.map((who, i) => ({ who, type, kind: i ? 'parent' : 'seen',
      field: 'Inside', link: !!i, value: places[i - 1], targetType: type }));
    if (occupant.trim()) rows.push({ who: occupant, type: 'character', kind: 'located',
      field: 'Location', link: true, value: places.at(-1), targetType: type });
    return rows;
  }
  return values.map(([field, value]) => {
    const action = { Relationship: 'relation', Name: 'alias', Status: 'status' }[kind];
    const branch = kind === 'Organization' && field === 'Branch of';
    return { who: name, field, value, type, tone, kind: branch ? 'parent' : action,
      link: branch || action === 'relation', targetType: type };
  });
}

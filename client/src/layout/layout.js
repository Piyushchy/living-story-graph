// The screen is a tree of tiles, described as data. A node is either a tile ({ id, size })
// or a split ({ dir: 'row' | 'col', size, children }). `size` is a share of the parent, not pixels.
// Reshaping the screen means editing this object; no markup changes.
export const LAYOUT = {
  dir: 'row',
  children: [
    { id: 'text', size: 42 },
    {
      dir: 'col',
      size: 58,
      children: [
        { id: 'graph', size: 60 },
        { dir: 'row', size: 40, children: [{ id: 'inspector', size: 55 }, { id: 'events', size: 45 }] },
      ],
    },
  ],
};

export const NOTES = {
  dir: 'row', children: [
    { id: 'text', size: 40 },
    { dir: 'col', size: 60, children: [{ id: 'graph', size: 43 }, { id: 'notes', size: 57 }] },
  ],
};

export function withPins(ids) {
  if (!ids.length) return NOTES;
  return {dir:'row',children:[
    {dir:'col',size:40,children:[
      {id:'text',size:57},
      {dir:'col',stack:true,size:43,children:ids.map(id => ({id,size:1}))}
    ]},NOTES.children[1]
  ]};
}

export function visibleLayout(node,hidden) {
  if(node.id) return hidden.includes(node.id) ? null : node;
  const children=node.children.map(n=>visibleLayout(n,hidden)).filter(Boolean);
  return children.length ? {...node,children} : null;
}

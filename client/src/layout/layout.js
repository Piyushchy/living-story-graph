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

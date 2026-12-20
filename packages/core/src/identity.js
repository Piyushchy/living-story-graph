// An entity is its id, never its name: the id is the inode, names and aliases are
// directory entries pointing at it. These two helpers keep that true when creating
// and looking up entities.

// A fresh id from a name: "Kitchen" -> kitchen, then kitchen-2, kitchen-3 ...
export function newId(entities, name) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'x';
  const taken = new Set(entities.map((e) => e.id));
  for (let n = 1; ; n++) {
    const id = n === 1 ? base : `${base}-${n}`;
    if (!taken.has(id)) return id;
  }
}

// Every entity a typed name could mean (its own name or any alias, ignoring case).
// More than one result is normal: the caller shows them all (with labels() hints) and the user picks.
export function matches({ entities, aliases, text }) {
  const t = text.trim().toLowerCase();
  return entities
    .filter((e) => e.name.toLowerCase() === t || aliases.some((a) => a.entity === e.id && a.text.toLowerCase() === t))
    .map((e) => e.id);
}

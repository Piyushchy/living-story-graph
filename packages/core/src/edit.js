import { newId } from './identity.js';

// Small pure edits the entity editor needs. Each takes the story and returns the next one,
// plus (where it matters) the documents to write.

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Add a field to a type's schema ("age", "personality"...). The key is made from the label
// and kept unique across the type and everything it extends. Returns null for an empty label.
export function addField(types, typeId, label) {
  const t = types[typeId];
  const name = label.trim();
  if (!t || !name) return null;
  const taken = new Set();
  for (let id = typeId, i = 0; id && types[id] && i < 8; id = types[id].extends, i++) (types[id].fields ?? []).forEach((f) => taken.add(f.key));
  const base = slug(name) || 'field';
  let key = base;
  for (let n = 2; taken.has(key); n++) key = `${base}-${n}`;
  return { ...t, fields: [...(t.fields ?? []), { key, label: name }] };
}

// An entity with one attribute set; an empty value removes it.
export function setAttr(entity, key, value) {
  const attrs = { ...entity.attrs };
  if (value === '' || value == null) delete attrs[key]; else attrs[key] = value;
  const { attrs: _old, ...rest } = entity;
  return Object.keys(attrs).length ? { ...rest, attrs } : rest;
}

// An entity with or without the 'disposable' flag.
export function setDisposable(entity, on) {
  const flags = (entity.flags ?? []).filter((f) => f !== 'disposable').concat(on ? ['disposable'] : []);
  const { flags: _old, ...rest } = entity;
  return flags.length ? { ...rest, flags } : rest;
}

// A new entity type (alien): its id comes from its name, it may extend another type (for the
// fields it inherits and its default state), and it starts with the style vars it was given.
// Returns { id, type } or null for an empty name.
export function addType(types, { name, base, vars = {}, vis = 'pin' }) {
  const n = name.trim();
  if (!n) return null;
  const id = newId(Object.keys(types).map((k) => ({ id: k })), n);
  const parent = base && types[base] ? types[base] : null;
  return { id, type: { name: n, ...(parent && { extends: base }), ...(parent?.state && { state: parent.state }), vis, vars } };
}

// Entities that still use a type, and types that extend it: why it cannot be deleted.
export const typeUsers = (types, entities, id) => [
  ...entities.filter((e) => e.type === id).map((e) => e.id),
  ...Object.keys(types).filter((t) => types[t].extends === id),
];

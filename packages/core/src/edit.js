import { newId } from './identity.js';
import { fieldsOf } from './types.js';
import { cmp } from './cursor.js';

// Small pure edits the entity editor needs. Each takes the story and returns the next one,
// plus (where it matters) the documents to write.

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Old entities kept fixed `attrs` ({ age: '12' }). Facts say where they were learned, so each attr
// becomes a fact on the first line the entity is in. Safe to run again: a field that is already a fact
// is skipped, and an entity in no line keeps its attrs.
export function attrsToFacts({ entities, events, types }) {
  const label = (type, key) => fieldsOf(types, type).find((f) => f.key === key)?.label ?? key;
  const order = [...events].sort((a, b) => cmp(a.at, b.at));
  const moved = new Map(); // event id -> emits to add
  const left = entities.map((en) => {
    const first = en.attrs && order.find((e) => (e.entities ?? []).includes(en.id));
    if (!first) return en;
    const have = new Set(events.flatMap((e) => (e.emits ?? []).filter((x) => x.kind === 'fact' && x.entity === en.id).map((x) => x.field.toLowerCase())));
    const add = Object.entries(en.attrs).map(([k, v]) => ({ kind: 'fact', entity: en.id, field: label(en.type, k), value: v })).filter((x) => !have.has(x.field.toLowerCase()));
    moved.set(first.id, [...(moved.get(first.id) ?? []), ...add]);
    const { attrs: _gone, ...rest } = en;
    return rest;
  });
  return { entities: left, events: events.map((e) => (moved.has(e.id) ? { ...e, emits: [...(e.emits ?? []), ...moved.get(e.id)] } : e)) };
}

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

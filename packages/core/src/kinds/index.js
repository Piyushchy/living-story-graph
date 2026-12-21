import { register } from './registry.js';

// seen: an entity appeared / was mentioned. 'appeared' wins over 'mentioned'.
register({
  name: 'seen',
  refs: (e) => [e.entity],
  apply: (s, e) => { if (s.seen[e.entity] !== 'appeared') s.seen[e.entity] = e.how; },
});

// relation: a line in the graph (tone: hostile | friendly | neutral).
// A later relation between the same two entities replaces the earlier one (hostile -> friendly).
register({
  name: 'relation',
  refs: (e) => [e.from, e.to],
  apply: (s, e) => {
    s.relations = s.relations.filter((r) => !(r.from === e.from && r.to === e.to));
    s.relations.push({ id: e.id, from: e.from, to: e.to, tone: e.tone ?? 'neutral', label: e.label });
  },
});

// parent: containment (water park inside New York). Latest parent wins.
register({ name: 'parent', refs: (e) => [e.child, e.parent], apply: (s, e) => { s.parentOf[e.child] = e.parent; } });

// clone: same shape as parent, used to fold clones under the main character.
register({ name: 'clone', refs: (e) => [e.child, e.of], apply: (s, e) => { s.cloneOf[e.child] = e.of; } });

// located: where an entity is right now. It stays true until a later located event
// changes it. place: null means "somewhere unknown". Not the same as parent
// (parent = a place inside a place; located = a character/item in a place).
register({
  name: 'located',
  refs: (e) => [e.entity, e.place],
  apply: (s, e) => { if (e.place) s.locatedAt[e.entity] = e.place; else delete s.locatedAt[e.entity]; },
});

// status: change of state (alive -> dead). Merges into the entity's status.
register({
  name: 'status',
  refs: (e) => [e.entity],
  apply: (s, e) => { s.status[e.entity] = { ...s.status[e.entity], ...e.set }; },
});

// fact: something learned about an entity at this point in the story (age 12, eyes green).
// The latest value of a field wins (field names ignore case); earlier ones stay in the events as history.
register({
  name: 'fact',
  refs: (e) => [e.entity],
  apply: (s, e) => { (s.facts[e.entity] ??= {})[e.field.toLowerCase()] = { field: e.field, value: e.value, at: e.at }; },
});

// vis: visibility tag, 'pin' (always on graph) or 'auto' (only when relevant).
register({ name: 'vis', refs: (e) => [e.entity], apply: (s, e) => { s.vis[e.entity] = e.vis; } });

// custom: a free-form story event; its meaning is the text and its entities.
register({ name: 'custom', refs: () => [], apply: () => {} });

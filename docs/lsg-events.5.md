LSG-EVENTS(5)                  File Formats                  LSG-EVENTS(5)

# NAME

events.json - the only way anything happens in the story

# FORMAT

    {
      "id": "e5",
      "at": [1, 5],                       chapter, n
      "kind": "custom",
      "text": "Lex sits in Chelsea Waterside Park",
      "quote": "On Earth, in New York City, ...",   text to highlight in the reader
      "entities": ["lex", "chelsea-park"],         highlighted when current
      "how": { "nyc": "mentioned" },               appeared (default) | mentioned
      "expand": false,                             true: show parent chains while current
      "emits": [ ...derived events... ]            the fork
    }

`quote` is searched for again each time, so editing the chapter text does not
break the link (no stored offsets).

# FORK (emits)

An event can emit derived events. They get the same `at`, an id `e5>0`, and a
`from` pointing back at the host. This is how one line of prose makes
a parent chain, a relation, a status change:

    "emits": [
      { "kind": "parent", "child": "chelsea-park", "parent": "nyc" },
      { "kind": "parent", "child": "nyc", "parent": "usa", "inferred": true }
    ]

# FIRST SEEN

The first time an entity is touched by any event, an automatic `seen` event is
added at that position: *appeared* by default, *mentioned* if `how` says so.
A later explicit `seen` with `how: appeared` upgrades a mention.

# KINDS

    seen      { entity, how }
    relation  { from, to, label?, tone: neutral|friendly|hostile }
              a later relation between the same two replaces the earlier one
    parent    { child, parent, inferred? }     latest parent wins; may be learned late
    clone     { child, of }                    same shape as parent
    located   { entity, place }    where it is now; stays true until changed.
              place: null = somewhere unknown. Drawn as a line labelled "at".
              Not the same as parent: parent = place inside place,
              located = character or item in a place.
    status    { entity, set: { state, ... } }  alive -> dead, titles, ...
    fact      { entity, field, value }   what the story says about someone: age, eyes, job.
              The latest at or before the cursor wins per field (case-insensitive);
              older ones stay, so the chapter each was learned in is on record.
    vis       { entity, vis: pin|auto }
    custom    plain story event

Add a kind with `register({ name, refs(e), apply(state, e) })`. `refs` lists the
entities it touches (used for first-seen). Nothing else needs to change.

# ENTITIES AND ALIASES

    entities.json  { id, type, name, flags?: ["disposable"] }
    aliases.json   { entity, text, from: [ch,n], to?: [ch,n] }

An alias is the name shown while `from <= cursor <= to`; the latest match wins,
otherwise `name`. The `id` never changes, so renaming never breaks a link, and a
clone is just another entity with a `clone` event.

`disposable` entities are nodes only while the current events point at them (their
`entities`, or anything their `emits` mention); they are never pinned and leave nothing behind.

# TYPES

    types.json  { name, extends?, fields?, vis, state?, vars }

`extends` inherits fields (character -> general: age, gender, personality). Fields only
suggest names when a fact is added; an entity has no fixed boxes. Old entities that
still carry `attrs` are turned into facts on their first line when loaded (`attrsToFacts`).
`vis` is the default visibility for the type; `state` the default status.

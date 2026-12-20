LSG-API(7)                    Miscellaneous                    LSG-API(7)

# NAME

api - the HTTP interface of the Living Story Graph server

# SYNOPSIS

    GET    /api/health
    GET    /api/story                 everything the client needs, in one request
    GET    /api/<collection>          list, in the order first stored
    GET    /api/<collection>/:id      one document
    POST   /api/<collection>          create (id is made if you leave it out)
    PUT    /api/<collection>/:id      create or replace (safe to retry)
    DELETE /api/<collection>/:id      remove

    collections:  entities  types  aliases  events

    GET    /api/chapters              ordered by number
    POST   /api/chapters              { id?, title?, text }  appended as the last chapter
                                      (an id you choose is kept; 409 if taken)
    PUT    /api/chapters/:id          { title?, text }  edit
    POST   /api/chapters/:id/move     { to }            1-based position
    DELETE /api/chapters/:id

    POST   /api/batch                 { put: { entities, events, aliases },
                                        del: { events: [ids], aliases: [ids] } }

Bodies are JSON. Errors are `{ "error": "reason" }`.

# STATUS CODES

    200 ok          201 created        204 deleted
    400 bad body (the reason says which field)
    404 not found   409 already exists, or still in use
    413 body too large (limit 10 MB)

# IDS

Documents are found by `id`, never by name. `POST /api/entities` with a name that
is already taken still succeeds and gets a different id (`kitchen`, `kitchen-2`).
Ids may contain `:` or `@` (a visibility event is `vis:earth@1.5`), so URL-encode them.

# TYPES IN USE

`DELETE /api/types/:id` answers **409** while entities use the type or another type
extends it. `?force=1` deletes anyway.

# ENTITIES IN USE

`DELETE /api/entities/:id` answers **409** while any event touches the entity
(directly or through something it emits). Add `?force=1` to delete anyway.
An entity's aliases are always deleted with it.

# CHAPTERS

Chapters are numbered 1..N. Events point at them as `at[0]`, and aliases as
`from[0]` / `to[0]`, so the server keeps them in step:

- **move**: the chapter's events and aliases follow it; the chapters it jumped
  over shift by one. `{ "to": 1 }` puts it first.
- **delete**: its events go with it, and the response lists them
  (`removedEvents`, `removedAliases`). Later chapters move down by one. An alias
  that merely ended in the chapter becomes open-ended.

The logic is `moveChapter` and `removeChapter` in `packages/core` (pure, tested);
the server only reads, calls them, and writes back what changed.

# BATCH

One link made in the reader is a new entity, its event, maybe an alias, and the
events after it renumbered. `POST /api/batch` takes them together. Every document is
checked first (each needs an `id` and passes the same shape rules as its collection);
if any is bad the answer is **400** naming it, and nothing is written. Writes are
upserts, so repeating a batch is safe. Ids to delete that do not exist are ignored.
The answer is `{ put: n, del: n }`.

# /api/story

    { types: { character: {...}, ... },   keyed by id
      entities, aliases, events,          lists
      chapters: { "1": "text..." },       by number
      chapterTitles: { "1": "Chapter 1" },
      chapterList: [ { id, no, title, text }, ... ] }   chapters as documents

This is the same shape as the fixtures, so the client can use either.

# VALIDATION

Shape only: required fields, `at` / `from` / `to` as `[chapter, n]` integers
from 1, `vis` as `pin` or `auto`. Whether an event refers to real entities is
the story's business, not the server's.

# SEE ALSO

lsg-deploy(7), lsg-events(5)

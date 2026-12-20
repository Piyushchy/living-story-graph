# Living Story Graph

Paste a novel, link the people, places and events, and step through the story as an
Obsidian-style graph. Chapter 1 of the sample novel is loaded as fake data.
MERN: MongoDB, Express, React, Node. Small modules that pass plain data to each other.

## Run it

```
docker compose up --build        # then open http://localhost:3001
```

Without Docker (in-memory store, nothing to install but Node 22):

```
cd client && npm install && npm run build && cd ../server && npm install
STATIC_DIR=../client/dist npm start
```

Just the demo, no server: `SINGLE=1 npm --prefix client run build`, then open
`client/dist/index.html`. It runs on the bundled sample and shows "Offline demo".

## Tests

```
npm test        # 71 core tests + 23 server tests, no database needed
```

## Manual pages (`docs/`)

`lsg.1.md` overview and layout · `lsg-events.5.md` event format ·
`lsg-reader.7.md` pasting a novel and linking lines ·
`lsg-collapse.7.md` collapse and visibility · `lsg-style.5.md` CSS ·
`lsg-identity.7.md` duplicate names · `lsg-api.7.md` HTTP API ·
`lsg-deploy.7.md` Docker and settings

## Status

- Done: core (events, first-seen, fork, aliases, collapse and close, focus,
  visibility manager, located, duplicate-name labels, chapter renumbering, novel
  splitting, line-to-event linking), Express API with in-memory and MongoDB stores,
  animated canvas graph, timeline, **chapters tab** (paste or open a markdown novel,
  split at headings, rename, edit, reorder, delete), **reader with select-to-link**
  (character, location, item, organization, event, relationship, status; autofill
  from names and aliases; disposable; appeared/mentioned; places), style editor,
  visibility manager, Dockerfile and compose. Offline, edits are kept in the browser.
- Also done: new types from the GUI (name, based on, look, downloadable CSS file), and
  editing after the fact: entity name, type, disposable, fields (and adding
  a field to a type), aliases with their from/to positions, event text, deleting entities
  (refused while in use) and events.
- Not yet: re-pointing an existing link to other words or other entities (delete it and
  link again), editing the relations, statuses or places of an existing event, and
  removing a field from a type.
- Not verified here: the Docker image build, and the MongoDB store against a real
  MongoDB. Neither was available where this was written. What was checked instead:
  the compose file validates, every Dockerfile step was replayed in a clean directory
  (lockfile install, client build, runtime start, full browser test against it), and
  the store tests pass on the in-memory store. Run `MONGO_URL=... npm --prefix server test`
  to run the same tests against your MongoDB.

## To improve 
  
- Add a node graph based linker to divine relationships
- Add obsidian compatible auto formatting
- I have tried to follow modularity principles in hopes later we can have pipes to make searches and external plugin easy to make (e.g we could have a search made FROM:lex(character) Type:Relationship Status:Friedly so filter will becomes easier and could be reused to makes many combinations in cli
- Optimize for phones (Make it graph only events could be traverse could be handled by volume keys)
- get real world feedback from authors about the learning curve they face while using the tool and how could it be improved
  

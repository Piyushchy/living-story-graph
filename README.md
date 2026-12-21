```
LSG(1)                        Living Story Graph                        LSG(1)
```

## NAME

**lsg** - turn a novel into an interactive graph that can be stepped through, event by event

[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/piyushchy/living-story-graph?utm_source=readme&utm_medium=badge)

## SYNOPSIS

```
docker compose up --build                    full application on port 3001
npm test                                     core and server tests
npm run dev                                  client (Vite) on port 5173
SINGLE=1 npm --prefix client run build       single-file browser demo
```

- Source: [github.com/Piyushchy/living-story-graph](https://github.com/Piyushchy/living-story-graph)
- Live demo: [piyushchy.github.io/living-story-graph](https://piyushchy.github.io/living-story-graph/)
- Bug reports: [issues](https://github.com/Piyushchy/living-story-graph/issues)
- Deployment workflow: [`.github/workflows/pages.yml`](.github/workflows/pages.yml)

## CONTENTS

- [Description](#description) and [features](#features)
- [Design](#design)
  - [Everything is an event](#everything-is-an-event)
  - [Entities are ids, names are labels](#entities-are-ids-names-are-labels)
  - [Aliases follow the story](#aliases-follow-the-story)
  - [Small stages that compose](#small-stages-that-compose)
  - [Each type owns its style](#each-type-owns-its-style)
- [Layout](#layout)
- [Installation](#installation) and [environment](#environment)
- [Tests](#tests)
- [Files](#files) (manual pages)
- [Status](#status), [bugs](#bugs) and [todo](#todo)
- [Stack](#stack) and [architecture](#architecture)
- [See also](#see-also)

## DESCRIPTION

**lsg** is a reading and annotation tool for long fiction. The author pastes a novel, selects passages of text, and links them to characters, locations, items, organisations, relationships and status changes. The tool then shows the story as an Obsidian-style, force-directed graph that can be advanced one event or one chapter at a time, so the graph always reflects what the reader knows at that point in the story.

The interface is divided into four resizable, maximisable tiles:

- **Text**: Write directly into a chapter. Linked lines are marked. A chapter strip handles import.
- **Graph**: Animated graph of the story at the current position.
- **Details**: Shows whatever was touched last: suggestions for selected words, a linked line's card, an entity's card, or instructions for getting started.
- **Events**: The timeline of every event in the story.

A first visit opens a blank chapter. A sample story is available with one click.

## FEATURES

- Select text and say who or what it is; then add to that line a fact (age, eyes…), a place, a relationship or a status change. Everyone on a line is *appeared* or *mentioned*. Suggestions are guessed from the selected words and from known names and aliases.
- A "Label: value" line (`Age: 23`) is offered as a fact about the person named just above it. Definitions and links can be added to anything, as facts, and the Details tile can swap places with the graph.
- Facts are events: an age said in chapter 2 is recorded as chapter 2, and the entity card shows what is known so far with the chapter of each.
- Create new entity types while linking (for example Alien, Spell or Faction) in addition to the built-in character, location, item and organisation. Each type has its own isolated style, and the field names it suggests for facts.
- Give any entity several aliases, each valid from a chosen point in the story.
- Step event by event or chapter by chapter. Changing mode never moves the cursor.
- Long location chains and groups of clones collapse, and can be expanded one link at a time. Entities can be pinned to remain on the graph.
- Editing, moving or deleting a chapter keeps links, aliases and numbering consistent.

## DESIGN

### Everything is an event

The story is a list of events, each placed at a position `[chapter, n]`, written `1.3`. No current state is stored. To see the story at a given point, the application replays the events up to that position.

An event may record that someone appeared, a relationship formed, a character moved, a status changed, one place lies inside another, or that something happened in the story.

- Moving forward or back means replaying more or fewer events.
- Characters, places, relationships and status changes all follow one pattern.
- Changing or deleting an event updates the whole graph. There is no state to repair.
- A new feature is a new event kind, which is a small function.
- Events go in and a graph comes out, with no side effects, which keeps testing simple.

See [`docs/lsg-events.5.md`](docs/lsg-events.5.md), [`packages/core/src/fold.js`](packages/core/src/fold.js) and [`packages/core/src/kinds/`](packages/core/src/kinds).

### Entities are ids, names are labels

An entity is identified by its id, never by its name. A name is a label that points at the id, as a directory entry points at an inode. Every link in the system (events, aliases, parents, locations) uses ids, so names need not be unique.

Two rooms called "Kitchen", or two characters called "Sam", are not a problem. When names clash, the graph adds a short hint built from the surroundings, such as `Kitchen (Lex's house)` and `Kitchen (Mira's house)`, and falls back to `#1`, `#2` in story order when there is nothing else to go on. Autofill lists every candidate and the author chooses. It never picks silently.

See [`docs/lsg-identity.7.md`](docs/lsg-identity.7.md), [`identity.js`](packages/core/src/identity.js) and [`labels.js`](packages/core/src/labels.js).

### Aliases follow the story

An alias is not a replacement name. It belongs to an entity id and a range of the story (`from`, and optionally `to`). The name displayed is the alias covering the current position, or the entity's own name when none does.

A character introduced as "the stranger" in chapter 1 and named "Mira" from `1.8` onward is one entity with two aliases, not two nodes to be merged later.

The displayed name is computed from the cursor and never stored. Stepping back therefore restores the earlier name, and later reveals do not leak into earlier chapters. Alias ranges move together with events when chapters are moved or deleted. Two entities may share an alias. Each resolves on its own, and the hints above tell them apart. An alias can be created directly from selected text.

See [`packages/core/src/alias.js`](packages/core/src/alias.js) and [`renumber.js`](packages/core/src/renumber.js).

### Small stages that compose

Processing is built from small functions that pass plain data to each other, in the manner of a shell pipeline:

```
raw events | fork | sort | firstSeen | fold(cursor) | buildGraph | styled | canvas
```

Preparing the events is `pipe(fork, sortEvents, firstSeen)`. Each stage takes a list of events and returns a list of events, and none knows about the others. Event kinds are registered through a small registry (`name`, `refs`, `apply`), so adding a kind requires no changes elsewhere.

The same structure is what allows searches and plugins to be added. Filters that take events or entities and return a subset can be chained and reused, from the interface or from a command line (see TODO).

See [`pipe.js`](packages/core/src/pipe.js), [`prepare.js`](packages/core/src/prepare.js) and [`kinds/registry.js`](packages/core/src/kinds/registry.js).

### Each type owns its style

Entity types are not limited to the built-in four. Each type has its own CSS rule, for example `.t-alien`, with variables for shape, fill, outline, size, glow and label colour. The graph can therefore be adjusted for any kind of entity a story needs.

- A new type may be based on an existing one. It starts with that type's look, fields and state colours (alive, dead, unconscious).
- Variables are scoped by class. Changing `--fill` on one type cannot affect another. Line styles live in a separate file, so restyling a relationship cannot change a node.
- A `status` event adds a state class such as `is-dead`, which is how story changes appear on the graph.
- A type's CSS can be downloaded as a file and committed to the code base, or kept in the database and edited from the interface.

See [`docs/lsg-style.5.md`](docs/lsg-style.5.md), [`client/src/styles/nodes/`](client/src/styles/nodes) and [`client/src/style/readStyle.js`](client/src/style/readStyle.js).

## LAYOUT

```
packages/core/     pure functions, no I/O, no DOM (tested)
  prepare.js       fork, sortEvents, firstSeen (pipe stages)
  kinds/           one small plugin per event kind
  fold.js          events and cursor to world state
  step.js          event-wise and chapter-wise stepping
  alias.js         which name to show at this point
  labels.js        hints for same-named entities
  identity.js      newId, matches
  collapse.js      generic folding of chains and clones
  focus.js         what is highlighted right now
  graph.js         state to nodes and lines
  novel.js, slot.js, quote.js, compose.js
                   the reader: split a novel, place and create links
  anchor.js        keeps a link attached to its words while the author types
  guess.js         guesses what a selected line is about
  line.js, edit.js editing a linked line or an entity after the fact
  renumber.js      chapter moves and deletes, with events and aliases following
  manager.js       visibility edits
server/            Express API; memory and MongoDB stores
client/            React and a canvas graph (d3-force); the only place with a DOM
  src/layout/      the resizable, maximisable tiles
  src/components/  text, composer, inspector (details), timeline, style editor
  src/graph/       engine, drawing, shapes, hit-testing; no React inside
  src/styles/      one CSS file per node type and one for edges
data/              chapter 1 fixtures
docs/              manual pages
e2e/               browser checks
```

Directories: [`packages/core`](packages/core), [`server`](server), [`client`](client), [`data`](data), [`docs`](docs), [`e2e`](e2e).

## INSTALLATION

### Docker

```
docker compose up --build
```

Open http://localhost:3001. Two containers are started: `mongo`, with its data in the `mongo-data` volume, and `app`, serving the API and the built client on one port. The first start fills an empty database with the sample chapter. Set `SEED: "0"` in `docker-compose.yml` to start empty.

### Without Docker

Requires Node 22. The default store is in memory, so data is lost when the server stops.

```
cd client && npm install && npm run build
cd ../server && npm install
STATIC_DIR=../client/dist npm start
```

### Browser-only demo

```
SINGLE=1 npm --prefix client run build
```

Open `client/dist/index.html`. There is no server, and work is kept in the browser's local storage. The `main` branch deploys this build automatically to [GitHub Pages](https://piyushchy.github.io/living-story-graph/), using [`pages.yml`](.github/workflows/pages.yml). For persistent, shared data, run the full application with Docker.

## ENVIRONMENT

```
PORT        3001      listen port
MONGO_URL   (empty)   empty selects the in-memory store
MONGO_DB    lsg       database name
SEED        1         0 = do not fill an empty database
SEED_DIR    data/     location of the sample story
STATIC_DIR  (empty)   serve the built client from this directory
```

## TESTS

```
npm test                                      100 core tests, 23 server tests; no database needed
python3 e2e/<name>.py                         browser checks: layout, write, author, firstrun, scene, facts, fields
MONGO_URL=mongodb://localhost:27017 npm --prefix server test
                                              also runs the store tests against MongoDB
```

The browser checks are described in [`e2e/README.md`](e2e/README.md).

## FILES

Manual pages are kept in [`docs/`](docs):

- [`lsg.1.md`](docs/lsg.1.md): overview and layout
- [`lsg-events.5.md`](docs/lsg-events.5.md): event format
- [`lsg-reader.7.md`](docs/lsg-reader.7.md): pasting a novel and linking lines
- [`lsg-collapse.7.md`](docs/lsg-collapse.7.md): collapse and visibility
- [`lsg-style.5.md`](docs/lsg-style.5.md): CSS and styling
- [`lsg-identity.7.md`](docs/lsg-identity.7.md): duplicate names
- [`lsg-api.7.md`](docs/lsg-api.7.md): HTTP API
- [`lsg-deploy.7.md`](docs/lsg-deploy.7.md): Docker and settings

## STATUS

Implemented:

- Core: events, first-seen tracking, forked events, aliases, collapse and close, focus, visibility, locations, duplicate-name labels, chapter renumbering, novel splitting, line-to-event linking, links that follow edits, and guessing from selected words.
- Express API with in-memory and MongoDB stores.
- Animated canvas graph, Dockerfile and Compose configuration.
- New entity types created from the linking composer. Every part of a link (what happens, who, where, relationship, status) is editable where it is read.

Not implemented:

- Re-pointing a link to different words. Delete the link and create it again.
- Removing a field from an entity type.
- A layout for narrow (phone) screens.

## BUGS

- Performance on very large stories (thousands of chapters) is not optimised. The graph state is recomputed from the first event on every step. Snapshot caching is planned.
- The Docker image build and the MongoDB store have not been verified against real infrastructure, because neither was available during development. As a substitute, the Compose file was validated, every Dockerfile step was replayed in a clean directory (lockfile install, client build, runtime start, full browser test), and the store tests pass against the in-memory store.

## TODO

- Cache graph computation with periodic snapshots.
- A node-based linker for defining relationships visually.
- Obsidian-compatible export and automatic formatting.
- Composable queries built on the pipe-style modules. Filters would chain and be reusable from a command line, for example `FROM:lex(character) TYPE:relationship STATUS:friendly`. The same stages would make external plugins straightforward to write.
- A phone-friendly, graph-only view in which events are traversed with the volume keys.
- Export of a story's graph for static CDN hosting.
- Feedback sessions with authors to measure the learning curve and improve the workflow.

## STACK

[MongoDB](https://www.mongodb.com/), [Express](https://expressjs.com/), [React](https://react.dev/) and [Node.js](https://nodejs.org/) (MERN), with a canvas graph renderer based on [d3-force](https://d3js.org/d3-force). [Docker](https://www.docker.com/) and Docker Compose for deployment, [Vite](https://vite.dev/) for the client build.

## ARCHITECTURE

[![Architecture diagram of living-story-graph](https://github.com/user-attachments/assets/c236a05a-313d-47d3-bb74-a19ba5882a03)](https://gitdiagram.com/piyushchy/living-story-graph?utm_source=readme&utm_medium=picture)

## SEE ALSO

[`lsg(1)`](docs/lsg.1.md), [`lsg-events(5)`](docs/lsg-events.5.md), [`lsg-api(7)`](docs/lsg-api.7.md), [`lsg-deploy(7)`](docs/lsg-deploy.7.md), [architecture diagram](https://gitdiagram.com/piyushchy/living-story-graph)

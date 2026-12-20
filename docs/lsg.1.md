LSG(1)                       Living Story Graph                       LSG(1)

# NAME

lsg - turn a novel into a graph you can step through, event by event

# SYNOPSIS

    npm test                 core tests + server tests (node:test)
    docker compose up --build                  the whole app on :3001
    npm run dev              the client (Vite) on :5173; run `npm start` for the API
    SINGLE=1 npm --prefix client run build     one-file demo in client/dist/index.html

# DESCRIPTION

Everything that happens in the story is an **event**. The graph and the timeline
are two views of the same list. `fold(events, cursor)` gives the world at a point
in the story; `buildGraph()` turns that into nodes and lines.

Each piece does one job and passes plain JSON to the next, like a shell pipeline:

    raw events | fork | sort | firstSeen | fold(cursor) | buildGraph | styled | canvas

# LAYOUT

    packages/core/     pure functions, no I/O, no DOM (tested)
      prepare.js       fork, sortEvents, firstSeen         (pipe stages)
      kinds/           one small plugin per event kind
      fold.js          events + cursor  ->  world state
      alias.js         which name to show at this point
      collapse.js      generic fold-away of chains and clones
      focus.js         what is highlighted right now
      labels.js        hints for same-named entities
      identity.js      newId, matches
      novel.js, slot.js, quote.js, compose.js   the reader: split, slot, link
      graph.js         state -> nodes and lines
      manager.js       visibility edits
    server/            Express API. One small file per job: resource.js (generic
                       CRUD), chapters.js, schemas.js, store/ (memory, mongo).
    client/            React + a canvas graph (d3-force). Only place with a DOM.
      src/graph/       engine, draw, shapes, hit-testing - no React inside
      src/style/       readStyle (CSS -> canvas), varsCss (GUI vars -> CSS)
      src/styles/      one css file per node type, one for edges
    data/              chapter 1 fixtures: types, entities, aliases, events, text
    docs/              these pages

# CURSOR AND MODES

A cursor is `[chapter, n]`, shown as `1.3`. `[0, 0]` is before the story.

- **Event-wise**: Forward/Back move one event. The current event is highlighted.
- **Chapter-wise**: Forward moves to the end of the next chapter; Back to the end
  of the previous one. In the last chapter, Forward finishes it.
- Switching mode **never moves the cursor**. At 1.3, switching to chapter-wise
  still shows 1.3 until you press Forward or Back.

# MOTION

New nodes and lines scale and fade in (0.28 s) next to a neighbour; removed ones
fade out where they were (0.2 s); dimming outside the focus eases in and out.
The animation loop runs only while something is moving. With
`prefers-reduced-motion` everything snaps. All timings live in
`client/src/graph/motion.js`.

# SEE ALSO

lsg-events(5), lsg-reader(7), lsg-collapse(7), lsg-style(5), lsg-identity(7), lsg-api(7), lsg-deploy(7)

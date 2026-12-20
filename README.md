# Living Story Graph

Paste a novel, link the people, places and events, and step through the story as an
Obsidian-style graph. Chapter 1 of the sample novel is loaded as fake data.
MERN: MongoDB, Express, React, Node. Small modules that pass plain data to each other.

## Run it

```
docker compose up --build        # then open http://localhost:3001
```

## [![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/piyushchy/living-story-graph?utm_source=readme&utm_medium=badge)
[![Architecture diagram of piyushchy/living-story-graph](https://gitdiagram.com/piyushchy/living-story-graph/diagram.png)](https://gitdiagram.com/piyushchy/living-story-graph?utm_source=readme&utm_medium=picture)
<img width="5096" height="6432" alt="piyushchy-living-story-graph-diagram" src="https://github.com/user-attachments/assets/c236a05a-313d-47d3-bb74-a19ba5882a03" />


## GitHub Pages

The `main` branch deploys automatically to
https://piyushchy.github.io/living-story-graph/ . Pages runs the browser-only
demo: it has no server or shared database, and each visitor's work is saved in
that browser. For persistent shared data, run the full app with Docker instead.

Without Docker (in-memory store, nothing to install but Node 22):

```
cd client && npm install && npm run build && cd ../server && npm install
STATIC_DIR=../client/dist npm start
```

Just the demo, no server: `SINGLE=1 npm --prefix client run build`, then open
`client/dist/index.html`. It starts on a blank chapter (with a one-click sample story) and keeps your work in the browser.

## Tests

```
npm test        # 82 core tests + 23 server tests, no database needed
python3 e2e/author.py   # browser checks, see e2e/README.md
```

## Manual pages (`docs/`)

`lsg.1.md` overview and layout · `lsg-events.5.md` event format ·
`lsg-reader.7.md` pasting a novel and linking lines ·
`lsg-collapse.7.md` collapse and visibility · `lsg-style.5.md` CSS ·
`lsg-identity.7.md` duplicate names · `lsg-api.7.md` HTTP API ·
`lsg-deploy.7.md` Docker and settings

## Status

- Done: core (events, first-seen, fork, aliases, collapse and close, focus, visibility,
  located, duplicate-name labels, chapter renumbering, novel splitting, line-to-event
  linking, links that follow edits, guessing from selected words), Express API with
  in-memory and MongoDB stores, animated canvas graph, Dockerfile and compose.
- The screen is four resizable, maximisable tiles: **Text** (write straight into the
  chapter, linked lines marked, chapter strip with import), **Graph**, **Details**
  (always the thing you last touched: suggestions to confirm for selected words, a
  linked line's card with everything editable, an entity's card, how to start) and
  **Events**. A first visit opens a blank chapter; a sample story is one click away.
- New types are made while linking, from the composer. Everything about a link (what
  happens, who, where, relationship, status) is editable where you read it.
- Not yet: re-pointing a link to other words (delete it and link again), removing a
  field from a type, a layout for narrow (phone) screens.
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

## Stack 
![MERN Stack](https://img.shields.io/badge/MERN-Stack-3FA037?style=for-the-badge&logo=mongodb&logoColor=white)![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)


  

LSG-COLLAPSE(7)             Miscellaneous             LSG-COLLAPSE(7)

# NAME

collapse - keep long chains and crowds off the graph until they matter

# DESCRIPTION

`collapse` knows only ids and a `parentOf` map. It does not know what a location
or a clone is, so the same two functions fold both:

    visible({ ids, pinned, focus, expanded })      -> Set of ids on screen
    collapse({ ids, parentOf, shown })             -> { links, under }

An entity is on screen when it is **pinned**, **in focus** (touched by the current
event or chapter), or **expanded** by the user.

# THE SYMBOLS

    ⋯n   on a line: n hidden entities sit between these two.
         Click it to open just that part of the chain.
    +n   on a node: n hidden entities are folded below it. Click to open them.
    ⋯n   above a node with no line: hidden ancestors, none of them shown.

Example, Earth > USA > New York > Chelsea park > house > kitchen:

    Earth (pinned) ──⋯2── Chelsea park (current)

Hidden ancestors that are not nodes at all (disposable ones that the current event
does not touch) are skipped, not counted.

    −    on a node you opened: click to close it again. Closing a node also
         closes whatever was opened beneath it.
    Collapse all   button, bottom right of the graph, shown while anything is open.

`foldAway(expanded, id, trees)` is the function behind −. A node is "loose"
(gets a −) only when it is on screen because you opened it, not because it is
pinned or part of the current event.

# VISIBILITY TAGS

    pin    always on the graph once seen
    auto   only when the current event/chapter touches it, or you expand it

The default comes from the type (`character: pin`, `location: auto`). Override
per entity with a `vis` event. An entity's card (*Show on graph*), or *Show or hide things on the graph* when nothing is chosen, adds one at the current
position, so a place that is vital now can be released later:

    pin Chelsea park at 1.5   ...   auto Chelsea park at 3.2

A manager edit at the same position as a story event wins.

# EXPAND

- An event with `"expand": true` pulls in the parent chain of its entities while
  it is current ("Lex in his kitchen"), then it collapses again.
- Clicking a symbol expands until you close it with − or move the cursor.
  Use `pin` to keep something.
- A character in the current event pulls in the place they are in (see
  `located` in lsg-events(5)), with that place's own chain collapsed.

# CLONES

    { "kind": "clone", "child": "lex-2", "of": "lex" }

With `lex` pinned and the clones `auto`, the graph shows `lex +2`. Click to see
the clones, or focus one of them.

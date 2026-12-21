LSG-READER(7)                  Miscellaneous                  LSG-READER(7)

# NAME

reader - write or paste a story, select lines, link them, change them later

# SYNOPSIS

    Text      the chapter you are writing; linked lines are marked in it
    Graph     the story so far, at the current event
    Details   what the selection already is; change it here
    Events    every link is an event, in the order the lines appear

Four tiles, one screen. Drag a divider to resize (arrow keys too, double-click to
reset), or use the corner button of a tile to maximise it. Sizes are remembered.

# FIRST RUN

A new visitor gets a blank chapter, ready to type into. Nothing has to be set up:
the kinds of things (character, location, item, organization) already exist. The
Details tile says what to do, and offers **Open the sample story** if you would
rather look around a finished one. A story you start is kept in this browser until
a server is connected.

# WRITING

The chapter is a plain text editor. Type, cut, paste: there is no separate edit mode.
Above it, the chapter bar, built for a story of any length (thousands of chapters
included):

    ‹  [ 12 ] of 3003  [ Arc 12: The Road ▾ ]  ›   ＋   Import…

The number is a box: type one and press Enter to jump there. ‹ › step to the previous
or next chapter. The title opens a searchable list: type a number ("12" finds 12, 120,
121…) or part of a title, move with the arrow keys, Enter opens, Escape closes. Only the
rows in view exist in the page, so the list costs the same at 5 chapters or 5000.

A chapter is listed under its title; while the title is still the placeholder
"Chapter N" and the text opens with a heading (`# The Inn`, `Chapter 12: Rain`), that
heading is used instead (`chapterLabel`). Below the bar: a box to rename the open
chapter, ← → to move it, **Delete** (two clicks; it says how many links go with it).

Links follow your edits. Type inside a linked line and the link grows with it; select
a whole linked line and type over it and the link follows the new words; cut off one
end and the link keeps what is left (`reanchor`). If an edit removes more than that,
the link is left as it was: it is still in the Events list.

## Import

Paste a novel (or open a `.md` / `.txt` file). It is split at headings and shown as
a preview whose titles you can edit before adding (the first 50 are editable; the rest keep
their headings and can be renamed afterwards):

    # Title  ## Title  ### Title        markdown headings
    Chapter 3: The Inn                  a line that starts with
    Prologue / Epilogue / Interlude     chapter, prologue, epilogue, interlude

Text before the first heading becomes its own chapter. With no headings, the whole
paste is one chapter. Line endings are normalised to `\n`.

# THE TILES

Every tile has **⤢** (maximise). Every tile except the graph also has **⇄**: it swaps
places with the graph, so the Details tile (a long definition, a list of facts) can take
the big area and the graph the small one. The tiles are data (`client/src/layout/layout.js`).

# THE DETAILS TILE

It always shows the thing you last touched:

    select new words      "Looks like" suggestions, then one question: who or what is it?
    caret in a linked line  that line's card
    click a node          that entity's card
    nothing               how to start; find an entity; visibility; look of kinds

## Suggestions (guess, then confirm)

Selecting words offers ready-made links; one click makes one, and the card for it
opens so you can fix what the guess got wrong. Guessing is plain English heuristics
(`guess`), deliberately cautious, and never saves anything by itself:

    Tom → Mira, hostile      a tone verb (shouted at, hugged...) between two names
    Tom is unconscious       a status word (died, woke, fainted...) and who it is about
    Event with Tom, Mira     the names, and the place after "in the ..."
    Tom is a new character   a capitalised name the story has not seen
    Lex: age = 23            a "Label: value" line (status panels, sheets): a fact about
                             the person named last just above the line

A new name is typed by its last word when the story has that type: Inn, Hall, Room ->
location; Panel, Sword, Ring -> item; Guild, Sect, Company -> organization; else
character. Names and aliases the story already knows are recognised first.

A "Label: value" line is never offered as new characters. If nobody is named above it,
the question becomes "Whose age is it?"; the answer links the line and records the fact
in one step. The "who or what" box is only pre-filled with words shaped like a name
(up to 4 words, no colon or comma), never with a sentence.

## A linked line's card

Everything attached to the line, editable in place: who and what is in it (add or
remove; each one is **appeared** or **mentioned**, appeared by default, one click to
switch), what it says (**＋ Fact**, **＋ Definition**, **＋ Link**, **＋ Connect**,
**＋ Status change**: facts, places, relationships with tone and label, status changes) and
what happens. A Definition is a fact named Definition with room to write; a Link is a fact
named Link whose value is a web address, shown as a link that opens in a new tab. A line with one
person in it needs no "who" when you add a fact. Nothing needs "delete and redo".

## An entity's card

**What we know**: each fact as of the story's position with the chapter it was said in
("age 12 · ch 2", the chapter links to the line), earlier values under History. Then
the lines it is in, appeared or mentioned in each. Under **Edit details**: name, kind,
disposable, aliases with their from/to positions, whether it is always on the graph or
only when the story touches it. The look of its kind is under **advanced**. Delete is
two clicks and refused while lines still use it. Facts are not typed on this card: they
are said by a line, so you click the line and use ＋ Fact there.

## A new kind from where you are reading

In the composer, **+ New type** sits under the question: a name, what to base it on, a
look. The next new thing you create there is made as that type. See lsg-style(5).

# LINKING A LINE BY HAND

Select any words. The composer says `will be event 2.3`: events in a chapter run in the
order their lines appear in the text, so a new one is slotted in where the line is and
the ones after it shift by one (`slotFor`, `shiftFrom`). There is no manual ordering.

    who or what is it?     an existing name or alias, or a new one of a chosen type

That is the only question. Everything else (a fact, where, a relationship, a status
change) is said afterwards on the line's card, each as an event on that line.

Saying who makes **one host event** for the line (kind `custom`, the selected text
as its `quote`). Anything derived is carried in the host's `emits` (a fact, a relation,
a status, "inside", "located at"), as lsg-events(5) describes. No offsets are stored.

Picking entities: type a name; existing entities matching the name or any alias are
listed, with `Create "name" as <type>`. Entities may share a name; pick by id, see
lsg-identity(7). **disposable** entities are small presences (a king's subjects, "the center of a
star"): on the graph while the current event touches them, drawn lighter with a broken
ring, and gone as soon as the story moves on. They are never pinned.
**appeared / mentioned** sets how the automatic first-seen event reads. A character or
item is *at* a place, a place is *inside* a bigger one.

## Joins

Everything that joins two things in a line is one shape, *this* `in` / `friendly` /
`neutral` / `hostile` *that* (`connect.js`). In a linked line, **＋ Connect** adds one:
pick the two ends from the line's own chips or by name (a new name can be created right
there, as disposable if you like). A row of `in` joins reads as a chain, and each `in ✕`
cuts just that join:

    Small room in ✕ Center of a star in ✕ Solar system of little renown

Selecting "In a small room, in the center of a star, in solar system of little renown, a
man was lying..." offers the whole setting as one suggestion: three places, joined, lower
case meaning disposable.

# MARKS

Strong yellow: the line the caret is in. Purple: in the current focus. Underline only:
linked elsewhere in the chapter. Events remember their line by its words; if the same
words occur earlier in the chapter, the quote is grown to the left until its first
occurrence is the line you chose (`quoteAt`).

# STORAGE

With a server, each link is one `POST /api/batch`, chapters use `/api/chapters`, and
saves go out in order. Deleting something cancels its pending save, so a late edit
can never bring a deleted thing back. Without a server, the story is kept in this
browser (`localStorage`); the header shows **Kept in this browser** and **Start over**
(two clicks) to begin on a blank page. If browser storage is unavailable the app still
works; it just does not remember.

# FILES

    packages/core/src/anchor.js     reanchor, lineAt: links follow edits
    packages/core/src/guess.js      guess: suggestions from selected words
    packages/core/src/line.js       withEntity, withEmit...: edit one line (pure)
    packages/core/src/connect.js    pipeEmit, pipeOf, chains: joins between things
    packages/core/src/shape.js      shapePoints: node outlines as data
    packages/core/src/novel.js      splitNovel
    packages/core/src/slot.js       slotFor, shiftFrom
    packages/core/src/quote.js      quoteAt, mentionedIn
    packages/core/src/compose.js    addLink: story + draft -> story + put
    packages/core/src/edit.js       attrsToFacts, setDisposable (pure)
    client/src/layout/              layout tree, Split, Tiles (generic)
    client/src/components/          Write, HighlightArea, ChapterStrip, Import,
                                    Composer, compose/*, inspector/*, Timeline
    e2e/                            browser checks (see e2e/README.md)

# SEE ALSO

lsg-events(5), lsg-identity(7), lsg-api(7), lsg-style(5)

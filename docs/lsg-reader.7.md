LSG-READER(7)                  Miscellaneous                  LSG-READER(7)

# NAME

reader - paste a novel, select lines, link them to the story

# SYNOPSIS

    Chapters tab    paste or open a markdown novel -> chapters
    Reader tab      read a chapter, select a line, say what it is
    Timeline tab    every link is an event; ✕ deletes the current one

# CHAPTERS

Paste a whole novel (or open a `.md` / `.txt` file) in the **Chapters** tab. It is
split at headings and shown as a preview whose titles you can edit before adding:

    # Title  ## Title  ### Title        markdown headings
    Chapter 3: The Inn                  a line that starts with
    Prologue / Epilogue / Interlude     chapter, prologue, epilogue, interlude

Text before the first heading becomes its own chapter. With no headings at all, the
whole paste is one chapter. Line endings are normalised to `\n`, so a selection's
position never depends on the platform that wrote the file.

Each chapter can be renamed, edited, moved up or down, read, or deleted (two clicks;
the button says how many events go with it). Moving or deleting renumbers the events
and aliases that point at chapters, with the same pure functions the server uses
(`moveChapter`, `removeChapter`; see lsg-api(7)).

# LINKING A LINE

In the **Reader** tab, select any words with the mouse (or finger, or keyboard).
A panel opens under the text saying `will be event 2.3`: events in a chapter run in
the order their lines appear in the text, so a new one is slotted in where the line
is and the ones after it shift by one (`slotFor`, `shiftFrom`). Then say what the
line is:

    Character  Location  Item  Organization     one button per type (add a type,
                                                and it gets a button)
    Event          what happens, who is in it, where
    Relationship   from -> to, friendly / neutral / hostile, optional label
    Status         something changes state (alive -> dead)

Every choice makes **one host event** for the line (kind `custom`, with the selected
text as its `quote`). Anything derived from it is carried in the host's `emits`
(a relation, a status, "inside", "located at"), exactly as lsg-events(5) describes.
Nothing else is stored: no offsets.

## Picking entities

Type a name: existing entities that match the name **or any alias** are listed, and
so is `Create “name” as <type>`. Entities may share a name (two "Kitchen"s); each is
listed with its hint, see lsg-identity(7), and you pick by id.

- *found in the text*: names and aliases that appear in the selected line (and in
  the event text you type) are offered as one-click `+ Name` suggestions.
- **disposable**, on a new entity: it appears in the event but is never kept on the
  graph (a crowd, "the subjects").
- **appeared / mentioned**: shown only for an entity not yet seen before this line.
  It sets how the automatic first-seen event reads.
- **At / Inside**: a character or item is *at* a place (`located`); a place is
  *inside* a bigger place (`parent`). A place can be created right there.
- **another name for this**: on an existing entity, adds the selected words as an
  alias that applies from this event on.

# MARKS

Every linked line is marked in the text. Strong yellow: the current event. Purple:
in the current focus (event or chapter). Underline only: linked elsewhere in the
chapter. Clicking a mark moves the cursor to its event.

Events remember their line by its words. If you edit the chapter, the mark follows
the words. If the same words occur earlier in the chapter, the quote is grown to the
left, word by word, until its first occurrence is the line you chose (`quoteAt`).

# EDITING AFTERWARDS

**Info tab.** Click a node, or type in "Find an entity" (disposable ones are listed too),
then **Edit**:

    Name, Type, disposable     disposable entities leave the graph at once
    Fields                     the ones its type defines (age, gender...); "Add field"
                               adds one to the type, for every entity of that type
    Names (aliases)            text, from, to: positions like 1.8; empty "to" = from
                               then on; an invalid position snaps back
    Delete entity              two clicks; refused while events still use it, and the
                               message says how many (delete or change those first)

**Timeline tab.** The current event has ✎ (edit its text in place; Enter or click away
to finish) and ✕ (delete it, two clicks). Deleting an event leaves a gap in the
numbering, which is harmless; a later link fills in around it.

Saves are debounced while you type and sent in order. Deleting something cancels its
pending save, so a late edit can never bring a deleted thing back.

# STORAGE

With a server, each link is one `POST /api/batch` (the new entities, the event, the
alias, and any shifted events together), and chapters use `/api/chapters`. Saves go
out in order. Without a server, edits are kept in this browser (`localStorage`) and
the header shows **Reset demo data** to go back to the sample. If browser storage is
unavailable, the app still works; it just does not remember.

# FILES

    packages/core/src/novel.js      splitNovel
    packages/core/src/slot.js       slotFor, shiftFrom
    packages/core/src/quote.js      quoteAt, mentionedIn
    packages/core/src/compose.js    addLink: story + draft -> story + put
    packages/core/src/edit.js       addField, setAttr, setDisposable (pure)
    client/src/components/          Chapters, Reader, Prose, Composer, compose/*,
                                    EntityEditor, PosInput

# SEE ALSO

lsg-events(5), lsg-identity(7), lsg-api(7)

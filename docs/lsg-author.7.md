LSG-AUTHOR(7)                Living Story Graph                LSG-AUTHOR(7)

# NAME

author - load the writing interface and track changes to an identity

# SYNOPSIS

    help
    search character: Lex | appeared
    author
    load

# START

The base build opens a command prompt. Search reads the local story
and lists up to 50 matches. Type author to activate the bundled author
interface or load to choose a JSON configuration. Reload returns to
the prompt. The demo activates author immediately and stores edits
under a separate key.

The JSON file supplies title, field suggestions by role, state suggestions
and the unidentified label. It selects a built-in view and cannot execute
code. A custom renderer still requires a code change.

# PRACTICE

The example uses excerpts and invented practice scenes. In chapter 114,
at 114.4, Midnight Realm is both a location and a character. Step back to
114.3 to find the visitor who only appears in that event. The unknown
figure is a different person. Step forward to 114.5 to see the name Keeper.

Edit a participant and select more than one role. The first role supplies
the icon. Multiple roles add a ring. Deselect a role to end it. Choose
Unidentified for a figure whose identity is uncertain. Tick Scene only
to restrict visibility to events that include this ID. Neither choice
creates or deletes a person. Add a display name on the reveal event.

Use + Attribute or + Link on an entry or its attribute. A grouping
attribute can have an empty value. Continue earlier attribute references
the earlier ID without restating the value. The event stores a snapshot
of the earlier path and value. Correcting an earlier label does not rewrite
those snapshots.

Use Who or Type and type a few letters. Suggestions come from events
matching the filters already selected. Enter applies the first match.
Click a filter chip to remove it. Clear removes all filters.

    type: location | type: character
    identity: unknown
    identity: temporary
    character: Lex | appeared | range: 20-113

# LIMITS

The log renders 30 events per page and offers 12 suggestions at a time.
The full story and indexes still live in memory. Local browser capacity
varies. Large projects should use the server. The scale test supplies a
mock API response and covers loading and querying. It does not measure
writing, the database, or a graph with 100,000 simultaneous visible nodes.

# TESTS

    python e2e/extension.py http://localhost:5173
    python e2e/event-log.py http://localhost:5173
    python e2e/log-scale.py http://localhost:5173

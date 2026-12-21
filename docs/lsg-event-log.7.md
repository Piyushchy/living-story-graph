LSG-EVENT-LOG(7)              Living Story Graph              LSG-EVENT-LOG(7)

# NAME

event log - follow a participant through chapters and correct the source record

# SYNOPSIS

    character: Lex
    character: Lex | appeared | range: 20-113
    mentioned | character: Lex | first
    location: Kitchen
    id: kitchen-2 | field: Part of
    lex | age

# FIND

Clear removes the current filters. Choose Who to pick a particular ID,
Presence for appeared or mentioned, Chapters for an inclusive range.
Click any filter chip to remove it. Type, Detail and free text can be
combined with these. Click a chapter to read its first match. Click a
position for the precise passage. Search covers the whole manuscript,
even beyond the graph's current position.

A type followed by a colon matches an exact name or alias. Name searches
with name: allow fragments. ID selects a single identity. Each filter
receives participant records from the previous filter. Field and value
narrow the same set of changes. Results are grouped by event afterward.
First appearances and first mentions are calculated independently from
the full chronology before filtering. These are recorded involvements,
not automatic detection of words in prose.

# WRITE

Select prose or press + Event. Type a name and pick the matching entry,
or choose a type and Create separate to create a new identity even when
the name is taken. Add other participants on the same event. Set each
one's presence separately. Character starts with an editable alive state.

Use + Attribute for any field. Add a subdetail to describe that field.
For example, Age can have Unit, which can have a Definition. The editor
uses parent IDs and stores the full path on each fact for playback.
Removing a field removes its descendants from this event.

Use Connect or change for links, nested locations, relationships, names,
clones or status. Add a target participant before linking to a new identity.
Save event commits the group. Edit corrects an existing record. Add a new
event for a later change to keep the earlier value. The log is editable
story history. It does not retain overwritten versions or deleted records.

# EXAMPLE

The standalone demo contains abridged chapter 1 passages and invented
practice passages in 20, 27 and 113. Other chapters are placeholders.
The example opens with a filtered search. Clear it to see all events.

# TEST

    node --test client/src/log/pipe.test.js
    python e2e/event-log.py http://localhost:5173

Use an empty offline build for browser tests. The older template gallery
and notebook browser scripts describe previous designs.

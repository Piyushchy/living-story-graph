LSG-IDENTITY(7)               Miscellaneous               LSG-IDENTITY(7)

# NAME

identity - why two kitchens, or two people called Sam, are not a problem

# DESCRIPTION

An entity is its **id**. The name is only a label, like a directory entry that
points at an inode. Every link in the system (events, aliases, parents,
`located`, collapse) uses ids, so nothing needs names to be unique:

    kitchen    "Kitchen"  parent: lex-house
    kitchen-2  "Kitchen"  parent: mira-house
    sam        "Sam"      located: kitchen
    sam-2      "Sam"      located: kitchen-2

# LABELS

`labels({ entities, aliases, state, cursor })` returns, for each entity, its
display name and a **hint**. The hint is empty when the name is unique. When
several entities share a name (after aliases are applied), the hint is the
shortest run of surrounding places no one else shares:

    Kitchen   (Lex's house)
    Kitchen   (Mira's house)
    Sam       (Lex's house › Kitchen)
    Sam       (Mira's house › Kitchen)
    Sam       #3              no place to go on: story order

For a place the context is its parents; for a character or item it is the place
they are in, then that place's parents. The graph shows the hint under the name;
the timeline, Visibility and Info panels append it in brackets.
Hints are worked out from the entities seen so far, so a twin that appears later
does not change labels early in the story.

# CREATING AND FINDING

    newId(entities, "Kitchen")   -> kitchen-3   first free id, never reused
    matches({ entities, aliases, text })
                                 -> every id the text could mean

`matches` returns a list on purpose. Autofill should show all candidates with
their hints and let the user pick; it must never pick one silently.

# ALIASES

An alias belongs to an id and a range of the story, so two entities can have the
same alias. Each resolves on its own; labels() then adds hints if they clash.

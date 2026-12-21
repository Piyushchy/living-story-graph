LSG-DISCOVERIES(7)             Living Story Graph             LSG-DISCOVERIES(7)

# NAME

discoveries - record what the reader learns, when they learn it

# SYNOPSIS

    Select text → review suggestions → choose a person
    Click a graph node → Learned at → Fact, Connect or Status change

# WALKTHROUGH

In the standalone demo, choose **Open the sample story** on a blank page.
The demo uses excerpts. Press Forward to follow six events. The first
two show the settings. Lex appears at 1.3. Mary Jane appears at 1.4
and becomes Mary at 1.5. Lex becomes Lex Williams at 1.6.
Switching step mode keeps your position.

To make your own panel, select consecutive lines such as

    Name: Lex Williams
    Age: 23
    Midnight Points: 0

Uncheck anything you want to leave out. Check **Show “Lex Williams”**
to change the graph label from this point. Choose the existing Lex.
Use Create only for a different person. Click the linked passage to
correct individual facts. Edit the display name separately under Edit details.

If you remember a detail later, click the person. Choose the event
where the reader learned it, even if that event is in a later chapter.
Use **Chapter unknown** to save a note until you find the source.
Choose an event and press Add at to publish the note to the timeline.

Use **Connect** for a place or a relationship. Add another connection
at a later event to change the relationship. A neutral connection in
the example records an encounter and makes no claim about friendship.

# STYLE

Open Style all Character nodes. Choose a state and change the color
or shape. Edit CSS variables directly accepts declarations such as
`--fill: #7965ef; --size: 16;`. Apply replaces the overrides for that
type and state. Download saves those overrides. The built-in stylesheet
and line styles stay separate.

# LIMITS

A panel needs one capitalized label per line. A mixed selection with
prose uses the normal reader. Selecting a place chain suggests one
interpretation. Check its direction before accepting. Undated notes
are working notes visible in Details. Timed facts require an event.

LSG-NOTEBOOK(7)                Living Story Graph                LSG-NOTEBOOK(7)

# NAME

notebook - record changes from ordinary prose and trace their sources

# SYNOPSIS

    Highlight words → About → What changes? → Value → Save note
    Search all chapters    Lex | age
                           Lex | form
                           East | part of
                           Second Dawn | definition

# AUTHOR WORKFLOW

Select the sentence where Lex realizes sixty years have passed.
Enter Lex, Age and 83. The previous value (23) is shown for context.
The inference belongs to the author. A time skip might involve suspended
animation. Each new observation keeps its passage and position.

Select Form and write Mountain for the same Lex. His identity, notes
and links survive. The Form field describes the story. It does not
change the renderer or its CSS.

A term is an entry too. Give Second Dawn a definition, then add whatever
else matters. Presets merely fill editable inputs. The author can type
any field, including one never used before.

Choose Link to entry to connect East to Guild through Part of.
Continue from Guild to add Guild → Part of → Council in the same event.
Changing Guild in the first row updates the next subject until edited.
For several simultaneous relationships, give each a distinct role.
For a changing attitude, make the relationship itself an entry, e.g.
Lex and Mary → Attitude → Wary. Link that entry to both participants.

# MODEL

An entry has a stable ID. A note has one source and an ordered list of
changes. Each change is (subject ID, field, text or target ID). Source
order decides which value is current for a subject and field. A new
target replaces the earlier edge. A text value such as Independent
ends it. Search keeps both. The graph shows explicit links between
visible entries. Shared events only highlight their participants here.

Search looks across all chapters, including future chapters. A single
phrase searches names, aliases, fields, values and quotes. Pipes narrow
by subject, field, value and quote, in that order. Click a chapter to
go there. The first 100 matches are displayed.

# LIMITS

A note without highlighted text goes at chapter end. Undated notes,
new namesakes, timed display names and CSS are in Timeline & styles.
Use the original line editor for corrections. Linked values store a
target ID and a caption. Change the target with a new notebook note.
The original editor only understands the caption. Hierarchies are
named links and do not enforce a single tree or prohibit cycles.

# TEST

    CHROME=/usr/bin/chromium python e2e/notebook.py http://localhost:5173

Run against a blank offline client. The standalone sample is a synthetic
test story with placeholder chapters between excerpts. To bundle another
sample, set VITE_NOTEBOOK_SAMPLE to a normalized story JSON string during
the single-file build.

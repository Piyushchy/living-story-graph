# e2e — browser checks

Drive the real page in Chromium (Playwright for Python). Each file is one area and prints `PASS`/`FAIL` lines.

    cd client && SINGLE=1 npx vite build      # single-file page, opens from file://
    python3 e2e/layout.py                     # tiling: resize, maximise, persistence
    python3 e2e/write.py                      # write in place: text editor, marks, chapters
    python3 e2e/author.py                     # inspector: guesses, line card, entity card, new type
    python3 e2e/firstrun.py                   # a first-time author on a blank page, start to finish
    python3 e2e/facts.py                      # an age said in chapter 2 is on record as chapter 2
    python3 e2e/fields.py                     # a status-panel chapter (status-panel.md): Label: value lines, definitions, links

Against a server, build normally and pass its address: `python3 e2e/write.py http://localhost:4010 server`.
Set `CHROME=/path/to/chrome` to use a specific browser.

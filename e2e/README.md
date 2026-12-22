# e2e — browser checks

Drive the real page in Chromium (Playwright for Python). Each file is one area and prints `PASS`/`FAIL` lines.

    cd client && SINGLE=1 npx vite build      # single-file page, opens from file://
    python3 e2e/layout.py                     # tiling: resize, maximise, persistence
    python3 e2e/write.py                      # write in place: text editor, marks, chapters
    python3 e2e/author.py                     # inspector: guesses, line card, entity card, new type
    python3 e2e/firstrun.py                   # a first-time author on a blank page, start to finish

Against a server, build normally and pass its address: `python3 e2e/write.py http://localhost:4010 server`.
Set `CHROME=/path/to/chrome` to use a specific browser.

`python3 e2e/graph_bench.py` is not a check: it steps through a large synthetic story (about 1000 entries) and prints how much work the graph does per step (style reads, redraws, frame time). Run it before and after a change to `client/src/graph/`.

import json, os, random, sys
from playwright.sync_api import sync_playwright
# How much work the graph does per step through a large story. Prints numbers, not PASS/FAIL:
# run it before and after a change to the graph and compare.
#   getComputedStyle  = style reads per step (each one forces a style recalculation)
#   draws             = canvas redraws per step
#   frame ms          = longest and mean gap between animation frames while the graph settles
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
DEFAULT = "file://" + os.path.abspath(os.path.join(ROOT, "client", "dist", "index.html"))
URL = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
PEOPLE, PLACES, CHAPTERS, PER = 700, 250, 120, 6

def story():
    rnd = random.Random(7)
    types = json.load(open(os.path.join(ROOT, "data", "types.json")))
    for t in ("character", "location"): types[t]["vis"] = "pin"  # pinned: everything seen stays on the graph
    ents = [{"id": f"p{i}", "type": "character", "name": f"Person {i}"} for i in range(PEOPLE)]
    ents += [{"id": f"l{i}", "type": "location", "name": f"Place {i}"} for i in range(PLACES)]
    events, chapters, n = [], [], 0
    for c in range(1, CHAPTERS + 1):
        chapters.append({"id": f"c-{c}", "no": c, "title": f"Chapter {c}", "text": "Text."})
        for k in range(1, PER + 1):
            who, other, place = f"p{rnd.randrange(PEOPLE)}", f"p{rnd.randrange(PEOPLE)}", f"l{rnd.randrange(PLACES)}"
            n += 1
            events.append({"id": f"e{n}", "at": [c, k], "kind": "custom", "text": f"Event {n}", "quote": "Text.",
                           "entities": [who, other, place], "emits": [{"kind": "located", "entity": who, "place": place}]})
    return {"types": types, "entities": ents, "aliases": [], "events": events, "chapterList": chapters}

COUNT = """() => {
  window.__n = { style: 0, draws: 0 };
  const gcs = window.getComputedStyle.bind(window);
  window.getComputedStyle = (...a) => { window.__n.style++; return gcs(...a); };
  const clear = CanvasRenderingContext2D.prototype.clearRect;
  CanvasRenderingContext2D.prototype.clearRect = function (...a) { window.__n.draws++; return clear.apply(this, a); };
}"""
STEP = """async (ms) => {
  const n = window.__n; n.style = 0; n.draws = 0;
  document.querySelector('[aria-label="Forward"]').click();
  const gaps = []; let last = performance.now(); const end = last + ms;
  while (performance.now() < end) {
    await new Promise((r) => requestAnimationFrame(r));
    const now = performance.now(); gaps.push(now - last); last = now;
  }
  return { style: n.style, draws: n.draws, frames: gaps.length, worst: Math.max(...gaps), mean: gaps.reduce((a, b) => a + b, 0) / gaps.length };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
    page = b.new_context(viewport={"width": 1500, "height": 900}).new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("localStorage.setItem('lsg.story.v1', " + json.dumps(json.dumps(story())) + ")")
    page.goto(URL)
    page.wait_for_timeout(1500)
    page.evaluate(COUNT)
    for _ in range(150): page.get_by_label("Forward").click()  # build up the story so far
    page.wait_for_timeout(2500)
    runs = [page.evaluate(STEP, 1500) for _ in range(10)]
    nodes = page.evaluate("document.querySelector('canvas.graph').lsg.model.nodes.length")
    edges = page.evaluate("document.querySelector('canvas.graph').lsg.model.links.length")
    avg = lambda k: sum(r[k] for r in runs) / len(runs)
    print(f"graph: {nodes} nodes, {edges} edges, 10 steps of 1.5 s")
    print(f"getComputedStyle per step: {avg('style'):.0f}")
    print(f"draws per step:            {avg('draws'):.0f}   (frames: {avg('frames'):.0f})")
    print(f"frame ms: mean {avg('mean'):.1f}  worst {max(r['worst'] for r in runs):.0f}")
    if errors: print("page errors:", errors[:3])
    b.close()

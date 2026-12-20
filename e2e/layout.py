import os, sys, tempfile
from playwright.sync_api import sync_playwright
DEFAULT = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "client", "dist", "index.html"))
URL = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
OUT = tempfile.gettempdir()
errors, results = [], []
def check(name, ok, detail=""):
    results.append(ok); print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1500, "height": 900}); page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(str(e))); page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(URL); page.wait_for_timeout(1200)
    w = lambda name: page.get_by_role("region", name=name).bounding_box()
    check("four tiles shown", all(page.get_by_role("region", name=n).count() == 1 for n in ["Text", "Graph", "Details", "Events"]))
    t0, g0 = w("Text"), w("Graph")
    check("text tile is the biggest on the left", t0["width"] > 500 and t0["height"] > 700, str(t0))
    page.screenshot(path=f"{OUT}/tiles.png")
    # drag the vertical gutter between text and the right column
    gut = page.get_by_role("separator").first; bb = gut.bounding_box()
    page.mouse.move(bb["x"] + 2, bb["y"] + 200); page.mouse.down(); page.mouse.move(bb["x"] + 202, bb["y"] + 200, steps=8); page.mouse.up(); page.wait_for_timeout(200)
    t1 = w("Text")
    check("dragging the divider widens the text tile", t1["width"] > t0["width"] + 150, f'{t0["width"]:.0f} -> {t1["width"]:.0f}')
    check("graph shrank to match", w("Graph")["width"] < g0["width"] - 150)
    page.reload(); page.wait_for_timeout(1000)
    check("size remembered after reload", abs(w("Text")["width"] - t1["width"]) < 4, f'{w("Text")["width"]:.0f}')
    page.get_by_role("separator").first.dblclick(); page.wait_for_timeout(200)
    check("double-click resets", abs(w("Text")["width"] - t0["width"]) < 4)
    page.get_by_role("separator").first.focus(); page.keyboard.press("ArrowRight"); page.keyboard.press("ArrowRight"); page.wait_for_timeout(100)
    check("arrow keys move a focused divider", w("Text")["width"] > t0["width"] + 40)
    page.get_by_role("separator").first.dblclick()
    # tiny drag cannot crush a tile
    gut = page.get_by_role("separator").first; bb = gut.bounding_box()
    page.mouse.move(bb["x"] + 2, bb["y"] + 200); page.mouse.down(); page.mouse.move(5, bb["y"] + 200, steps=6); page.mouse.up(); page.wait_for_timeout(150)
    check("a tile never shrinks below its minimum", w("Text")["width"] > 100, f'{w("Text")["width"]:.0f}')
    page.get_by_role("separator").first.dblclick()
    # maximise graph, restore
    page.get_by_role("button", name="Maximise Graph").click(); page.wait_for_timeout(300)
    check("maximise: only the graph is shown, large", sum(page.get_by_role("region", name=n, exact=True).count() for n in ["Text","Graph","Details","Events"]) == 1 and w("Graph")["width"] > 1400)
    ok = page.evaluate("() => { const c = document.querySelector('canvas.graph'); return c.width > 1000 }")
    check("canvas followed the new size", ok)
    page.get_by_role("button", name="Restore Graph").click(); page.wait_for_timeout(300)
    check("restore brings the four tiles back", sum(page.get_by_role("region", name=n, exact=True).count() for n in ["Text","Graph","Details","Events"]) == 4)
    check("no page errors", not errors, "; ".join(errors[:3]))
    b.close()
print(f"{sum(results)}/{len(results)} passed"); sys.exit(0 if all(results) else 1)

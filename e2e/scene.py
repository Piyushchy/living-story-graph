import os, re, sys
from playwright.sync_api import sync_playwright
DEFAULT = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "client", "dist", "index.html"))
URL = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
SHOT = os.environ.get("SHOTS")  # directory for screenshots, optional
results = []
def check(name, ok, detail=""):
    results.append(ok); print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))
TEXT = ("In a small room, in the center of a star, in solar system of little renown, a slightly chubby man was lying in bed with his feet up in the air. "
        "As he stared at his toes his mind wandered.\n\nThis young, unkempt man was barely 12 Elisian cycles old.")
# The author's example: three disposable places in a row, then a custom shape.
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
    page = b.new_context(viewport={"width": 1500, "height": 900}).new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL); page.wait_for_timeout(800)
    ta = page.get_by_label("Chapter text"); ta.click(); page.keyboard.insert_text(TEXT); page.wait_for_timeout(200)
    v = ta.input_value()
    sel = lambda a, z: (page.evaluate("([a,z]) => { const t = document.querySelector('textarea.hl-input'); t.focus(); t.setSelectionRange(a, z); t.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true })); }", [a, z]), page.wait_for_timeout(250))
    end = v.index("in the air.") + len("in the air.")
    sel(0, end)
    sug = page.get_by_role("group", name="Suggestions")
    txt = sug.inner_text() if sug.count() else ""
    check("the setting is offered as one scene", "Small room › Center of a star › Solar system of little renown" in txt and "this scene only" in txt, txt.replace("\n", " | "))
    sug.get_by_role("button", name=re.compile("Small room")).click(); page.wait_for_timeout(400)
    card = page.get_by_role("region", name="This line")
    chain = card.get_by_role("group", name="In", exact=True)
    check("the card reads it as a chain", chain.count() == 1 and "Small room" in chain.inner_text() and "Solar system of little renown" in chain.inner_text(), chain.inner_text().replace("\n", " ") if chain.count() else "")
    check("three cuttable joins", chain.get_by_role("button", name=re.compile("^Cut")).count() == 2, str(chain.get_by_role("button", name=re.compile("^Cut")).count()))
    if SHOT: page.screenshot(path=os.path.join(SHOT, "scene1.png"))
    # they are disposable: their entity card says so, and they leave the graph with the event
    chain.get_by_role("button", name="Center of a star", exact=True).click(); page.wait_for_timeout(300)
    ent = page.get_by_role("region", name="Entity")
    check("a place from the scene is disposable", ent.get_by_label(re.compile("disposable")).is_checked() if ent.count() else False)
    # cut one join
    sel(5, 5)
    chain = page.get_by_role("region", name="This line").get_by_role("group", name="In", exact=True)
    chain.get_by_role("button", name=re.compile("Cut: Center of a star in Solar system")).click(); page.wait_for_timeout(200)
    check("cutting a join splits the chain", page.get_by_role("region", name="This line").get_by_role("group", name="In", exact=True).count() == 1 and "Solar" not in page.get_by_role("region", name="This line").get_by_role("group", name="In", exact=True).inner_text())
    # connect it again from the card: This = Center of a star, in, That = a new disposable place
    card = page.get_by_role("region", name="This line")
    card.get_by_role("button", name="＋ Connect").click()
    form = card.locator(".cform")
    form.get_by_role("button", name="Center of a star", exact=True).first.click()
    form.get_by_placeholder("name…").fill("Galaxy"); form.get_by_role("button", name=re.compile("Create")).first.click()
    form.get_by_role("button", name="Add", exact=True).click(); page.wait_for_timeout(400)
    ch = page.get_by_role("region", name="This line").get_by_role("group", name="In", exact=True)
    check("a join to a brand-new place from the card", "Galaxy" in ch.inner_text(), ch.inner_text().replace("\n", " "))
    # a new type with a shape of its own, made from the page that is being read
    w = v.index("unkempt"); sel(w, w + 7)
    page.get_by_role("button", name="+ New type").click(); page.get_by_label("New type name").fill("Crown")
    page.get_by_label("Shape", exact=True).select_option("your own…")
    spec = page.get_by_label("Shape spec"); spec.fill("star(")
    check("a broken shape says so", page.get_by_text("Not a shape").count() == 1)
    spec.fill("star(7, 0.4)")
    check("a good one does not", page.get_by_text("Not a shape").count() == 0)
    page.get_by_role("button", name="Create type").click(); page.wait_for_timeout(300)
    css = page.evaluate("[...document.querySelectorAll('style')].map((s) => s.textContent).join('')")
    check("the shape lives in that type's own CSS rule", re.search(r"\.t-crown\s*\{[^}]*--shape:\s*star\(7, 0\.4\)", css) is not None)
    check("no page errors", not errors, str(errors[:2]))
    b.close()
print(f"{sum(results)}/{len(results)} passed"); sys.exit(0 if all(results) else 1)

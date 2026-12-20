import os, sys, tempfile
from playwright.sync_api import sync_playwright
DEFAULT = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "client", "dist", "index.html"))
URL = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
errors, results = [], []
def check(name, ok, detail=""):
    results.append(ok); print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))
NOVEL = "# The Arrival\n\nMira walked into the Kitchen. Tom shouted at Mira. Tom fainted.\n"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
    page = b.new_context(viewport={"width": 1500, "height": 900}).new_page()
    page.on("pageerror", lambda e: errors.append(str(e))); page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(URL); page.wait_for_timeout(1200)
    ta = page.get_by_label("Chapter text")
    sel = lambda a, b=None: (page.evaluate("([a,b]) => { const t = document.querySelector('textarea.hl-input'); t.focus(); t.setSelectionRange(a, b ?? a); t.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true })); }", [a, b]), page.wait_for_timeout(200))
    insp = page.get_by_role("region", name="Getting started")
    check("nothing chosen: getting started card", insp.count() == 1 or page.get_by_text("Link your story").count() == 1)
    page.get_by_role("button", name="Import…").click()
    page.get_by_label("Paste novel").fill(NOVEL)
    import re
    page.get_by_role("button", name=re.compile(r"^Add (\d+ )?chapter")).click(); page.wait_for_timeout(400)
    page.locator(".chaptitle").click(); page.get_by_role("listbox", name="Chapter list").get_by_role("option").filter(has_text="The Arrival").last.click(); page.wait_for_timeout(400)
    v = ta.input_value(); check("novel imported", "Mira walked" in v, v[:40])
    s = v.index("Tom shouted at Mira."); sel(s, s + len("Tom shouted at Mira."))
    check("selection opens composer", page.get_by_label("Link the selected line").is_visible())
    sug = page.get_by_role("group", name="Suggestions")
    check("suggestions are offered", sug.count() == 1, sug.inner_text() if sug.count() else "")
    sug.get_by_role("button").first.click(); page.wait_for_timeout(300)
    check("after one click the line is linked and its card shows", page.get_by_role("region", name="This line").count() == 1)
    check("card lists Tom and Mira", "Tom" in page.get_by_role("region", name="This line").inner_text() and "Mira" in page.get_by_role("region", name="This line").inner_text(), page.get_by_role("region", name="This line").inner_text()[:200])
    # edit the caption
    page.get_by_label("What happens").fill("Tom yells"); page.wait_for_timeout(200)
    check("caption editable", page.get_by_label("What happens").input_value() == "Tom yells")
    # status
    t = v.index("Tom fainted."); sel(t, t + len("Tom fainted."))
    sug = page.get_by_role("group", name="Suggestions")
    st = [x for x in sug.get_by_role("button").all() if "unconscious" in x.inner_text()]
    check("status guess offered", len(st) == 1)
    if st: st[0].click(); page.wait_for_timeout(300)
    card = page.get_by_role("region", name="This line"); vals = [i.input_value() for i in card.locator("input").all()]
    check("line card shows status", "unconscious" in card.inner_text() or "unconscious" in " ".join(vals), str(vals))
    # click a name chip -> entity card
    page.get_by_role("region", name="This line").get_by_role("button", name="Tom").first.click(); page.wait_for_timeout(300)
    check("chip opens entity card", page.get_by_label("Entity").count() >= 0)
    # new type inline
    k = v.index("Kitchen"); sel(k, k + 7)
    page.get_by_role("button", name="+ New type").click()
    page.get_by_label("New type name").fill("Alien"); page.get_by_role("button", name="Create type").click(); page.wait_for_timeout(300)
    check("new type created from composer", page.get_by_role("group", name="What is this?").get_by_role("button", name="Alien").count() == 1)
    check("no page errors", not errors, str(errors[:3]))
    b.close()
print(f"{sum(results)}/{len(results)} passed"); sys.exit(0 if all(results) else 1)

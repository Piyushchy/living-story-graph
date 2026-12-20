import os, re, sys, tempfile
from playwright.sync_api import sync_playwright
DEFAULT = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "client", "dist", "index.html"))
URL = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
results = []
def check(name, ok, detail=""):
    results.append(ok); print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))
# A first-time author: blank page, types a story, links it, fixes it, all without leaving the screen.
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
    page = b.new_context(viewport={"width": 1500, "height": 900}).new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL); page.wait_for_timeout(800)
    ta = page.get_by_label("Chapter text")
    check("a blank chapter is ready to type into", ta.is_editable() and ta.input_value() == "")
    check("nothing on the graph yet", page.locator(".hl-back mark").count() == 0)
    ta.click(); page.keyboard.type("Mira opened the door of the Old Inn. Tom shouted at Mira.")
    v = ta.input_value()
    sel = lambda a, b: (page.evaluate("([a,b]) => { const t = document.querySelector('textarea.hl-input'); t.focus(); t.setSelectionRange(a, b); t.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true })); }", [a, b]), page.wait_for_timeout(200))
    s = v.index("Tom shouted at Mira."); sel(s, s + 20)
    sug = page.get_by_role("group", name="Suggestions")
    check("selected words are guessed at", "Tom → Mira, hostile" in sug.inner_text())
    sug.get_by_role("button", name=re.compile("Tom → Mira")).click(); page.wait_for_timeout(300)
    card = page.get_by_role("region", name="This line")
    check("the new link is shown in its card, relationship included", "Tom → Mira" in card.inner_text())
    # fix a hole: it was not hostile, and it happened at the inn
    card.get_by_label("Tone").select_option("neutral"); page.wait_for_timeout(200)
    check("tone can be changed in place", card.get_by_label("Tone").input_value() == "neutral")
    card.get_by_role("button", name="＋ Connect").click()
    form = card.locator(".cform")
    form.get_by_role("button", name="Tom", exact=True).first.click()
    form.get_by_placeholder("name…").fill("Inn"); page.wait_for_timeout(200)
    create = form.get_by_role("button", name=re.compile("Create"))
    check("a place can be made right there", create.count() >= 1)
    create.first.click(); form.get_by_role("button", name="Add", exact=True).click(); page.wait_for_timeout(300)
    check("the card now says where", "Inn" in card.inner_text(), card.inner_text()[:160])
    # the chapter is still editable: edit inside the linked words, link follows
    sel(s + 4, s + 4); page.keyboard.type(" loudly"); page.wait_for_timeout(300)
    check("typing inside the link keeps it", page.get_by_role("region", name="This line").count() == 1)
    # new type from the composer
    d = ta.input_value().index("door"); sel(d, d + 4)
    page.get_by_role("button", name="+ New type").click(); page.get_by_label("New type name").fill("Thing")
    page.get_by_role("button", name="Create type").click(); page.wait_for_timeout(300)
    check("new type appears among the kinds without leaving the page", page.get_by_role("group", name="What is this?").get_by_role("button", name="Thing").count() == 1)
    # survives a reload (kept in this browser)
    page.reload(); page.wait_for_timeout(800)
    check("reload keeps the story", "Mira opened the door" in page.get_by_label("Chapter text").input_value())
    check("no page errors", not errors, str(errors[:2]))
    b.close()
print(f"{sum(results)}/{len(results)} passed"); sys.exit(0 if all(results) else 1)

import os, re, sys
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
URL = sys.argv[1] if len(sys.argv) > 1 else "file://" + os.path.abspath(os.path.join(HERE, "..", "client", "dist", "index.html"))
results = []
def check(name, ok, detail=""):
    results.append(ok); print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))
# A status-panel chapter (e2e/status-panel.md): "Label: value" lines, world terms, an alias. Checked as an author would use it.
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
    page = b.new_context(viewport={"width": 1500, "height": 900}).new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL); page.wait_for_timeout(800)
    page.get_by_role("button", name="Import…").click()
    page.evaluate("""(txt) => { const t = document.querySelector('textarea[aria-label="Paste novel"]'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, txt); t.dispatchEvent(new Event('input', { bubbles: true })); }""", open(os.path.join(HERE, "status-panel.md")).read()); page.wait_for_timeout(400)
    page.get_by_role("button", name=re.compile(r"^Add 2 chapters")).click(); page.wait_for_timeout(800)
    page.get_by_label("Next chapter").click(); page.wait_for_timeout(400)
    comp = page.get_by_label("Link the selected line"); card = page.get_by_role("region", name="This line")
    def sel(s):
        page.evaluate("""(s) => { const t = document.querySelector('textarea.hl-input'); const i = t.value.indexOf(s); t.focus(); t.setSelectionRange(i, i + s.length); t.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true })); }""", s); page.wait_for_timeout(250)
    sel("Lex"); comp.get_by_role("button", name=re.compile("Create “Lex” as")).click(); page.wait_for_timeout(300)

    sel("Age: 23"); sug = comp.get_by_role("group", name="Suggestions")
    check("a field line is offered as a fact about the person above it", sug.get_by_role("button", name="＋ Lex: age = 23").count() == 1, sug.inner_text())
    check("and not as a new character", "new character" not in comp.inner_text())
    check("the box is not pre-filled with the line", comp.get_by_placeholder("Name of the person, place or thing…").input_value() == "")
    check("it asks whose, not who or what", comp.get_by_text("Whose age is it?").count() == 1)
    sug.get_by_role("button", name="＋ Lex: age = 23").click(); page.wait_for_timeout(300)
    check("one click records it on the line", page.get_by_role("region", name="This line").get_by_label("age of Lex", exact=False).input_value() == "23")

    sel("Midnight Points: 0"); check("every field line works the same", comp.get_by_role("button", name="＋ Lex: midnight points = 0").count() == 1)
    comp.get_by_role("button", name="＋ Lex: midnight points = 0").click(); page.wait_for_timeout(300)

    sel("the Midnight Inn"); check("a name ending in Inn is a place", comp.get_by_role("button", name="＋ Midnight Inn is a new location").count() == 1)
    sel("Mary")
    tick = comp.locator("label.tick"); nt = comp.get_by_role("button", name="+ New type")
    tb, nb = tick.bounding_box(), nt.bounding_box()
    check("the alias tick and + New type do not overlap", nb["y"] >= tb["y"] + tb["height"] - 1, f"{tb} {nb}")
    check("the box is pre-filled for a name", comp.get_by_placeholder("Name of the person, place or thing…").input_value() == "Mary")

    sel("Status Panel"); check("a Panel is an item", comp.get_by_role("button", name="＋ Status Panel is a new item").count() == 1)
    comp.get_by_role("button", name="＋ Status Panel is a new item").click(); page.wait_for_timeout(300)
    card = page.get_by_role("region", name="This line")
    card.get_by_role("button", name="＋ Definition").click()
    check("one person on the line: the definition is about it", card.locator(".cform .pickchip").count() == 1)
    card.get_by_label("Definition", exact=True).fill("A panel that hovers in front of Lex and shows his stats."); card.get_by_role("button", name="Add", exact=True).click(); page.wait_for_timeout(250)
    card.get_by_role("button", name="＋ Link").click(); card.get_by_label("Link", exact=True).fill("wiki.example.com/status-panel"); card.get_by_role("button", name="Add", exact=True).click(); page.wait_for_timeout(250)
    card.get_by_role("button", name="Status Panel", exact=True).first.click(); page.wait_for_timeout(300)
    know = page.get_by_label("What we know")
    check("the definition shows in full", "hovers in front of Lex" in know.inner_text(), know.inner_text())
    a = know.locator("a")
    check("the link opens in a new tab", a.count() == 1 and a.get_attribute("href") == "https://wiki.example.com/status-panel" and a.get_attribute("target") == "_blank")

    gt, dt = page.get_by_role("region", name="Graph").bounding_box(), page.get_by_role("region", name="Details").bounding_box()
    page.get_by_role("button", name="Swap Details with Graph").click(); page.wait_for_timeout(300)
    gt2, dt2 = page.get_by_role("region", name="Graph").bounding_box(), page.get_by_role("region", name="Details").bounding_box()
    check("Details and Graph change places", abs(dt2["y"] - gt["y"]) < 2 and abs(gt2["y"] - dt["y"]) < 2, f"{gt} {dt} -> {gt2} {dt2}")
    check("the graph tile has no swap button", page.get_by_role("button", name=re.compile("Swap Graph")).count() == 0)
    check("no page errors", not errors, str(errors[:3]))
    b.close()
print(f"{sum(results)}/{len(results)} passed"); sys.exit(0 if all(results) else 1)

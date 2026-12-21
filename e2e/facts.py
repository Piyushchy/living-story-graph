import os, re, sys
from playwright.sync_api import sync_playwright
DEFAULT = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "client", "dist", "index.html"))
URL = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
results = []
def check(name, ok, detail=""):
    results.append(ok); print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))
# The author's example: Lex is in chapter 1, his age is said in chapter 2, and that is on record as an event.
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
    page = b.new_context(viewport={"width": 1500, "height": 900}).new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL); page.wait_for_timeout(800)
    ta = page.get_by_label("Chapter text")
    sel = lambda a, b: (page.evaluate("([a,b]) => { const t = document.querySelector('textarea.hl-input'); t.focus(); t.setSelectionRange(a, b); t.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true })); }", [a, b]), page.wait_for_timeout(200))
    comp = page.get_by_label("Link the selected line"); card = page.get_by_role("region", name="This line")
    ta.click(); page.keyboard.type("Lex was here."); v = ta.input_value()
    sel(0, 3)
    check("selecting words asks one thing: who or what is it", comp.get_by_text("Who or what is it?").count() == 1 and comp.get_by_role("group", name="What is this?").count() == 0)
    comp.get_by_role("button", name=re.compile("Create “Lex” as")).click(); page.wait_for_timeout(300)
    check("saying who is enough: the line is linked", card.count() == 1 and "Lex" in card.inner_text())
    check("the default is appeared", card.get_by_role("button", name=re.compile("Lex appeared here")).count() == 1)
    card.get_by_role("button", name=re.compile("Lex appeared here")).click(); page.wait_for_timeout(200)
    check("one click switches it to mentioned", card.get_by_role("button", name=re.compile("Lex mentioned here")).count() == 1)
    # chapter 2: Lex again, and his age is said
    page.get_by_role("button", name="New chapter").click(); page.wait_for_timeout(400)
    ta = page.get_by_label("Chapter text"); ta.click(); page.keyboard.type("Lex was twelve years old.")
    sel(0, 3); comp.get_by_role("button", name=re.compile("Lex")).first.click(); page.wait_for_timeout(300)
    card = page.get_by_role("region", name="This line")
    card.get_by_role("button", name="＋ Fact").click()
    check("a line about one person is about them: no need to pick again", card.locator(".cform .pickchip").count() == 1)
    card.get_by_label("What is said").fill("Age"); card.get_by_label("Value").fill("12")
    card.get_by_role("button", name="Add", exact=True).click(); page.wait_for_timeout(300)
    check("the fact is on the line, editable", card.get_by_label("Age of Lex").input_value() == "12")
    card.get_by_role("button", name="Lex", exact=True).first.click(); page.wait_for_timeout(300)
    know = page.get_by_label("What we know")
    check("the entity card says what is known and in which chapter", re.search(r"age\s+12\s+· ch 2", know.inner_text()) is not None, know.inner_text())
    check("no fixed empty fields on the card", page.get_by_label("Age", exact=True).count() == 0 and "Personality" not in page.get_by_role("region", name="Entity").inner_text())
    check("the name and type are under Edit details", page.get_by_role("region", name="Entity").get_by_text("Edit details").count() == 1)
    check("no page errors", not errors, str(errors[:3]))
    b.close()
print(f"{sum(results)}/{len(results)} passed"); sys.exit(0 if all(results) else 1)

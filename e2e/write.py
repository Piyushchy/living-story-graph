import os, sys, tempfile
from playwright.sync_api import sync_playwright
DEFAULT = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "client", "dist", "index.html"))
URL = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
SERVER = len(sys.argv) > 2 and sys.argv[2] == "server"
OUT = tempfile.gettempdir()
errors, results = [], []
def check(name, ok, detail=""):
    results.append(ok); print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))

NOVEL = "# The Arrival\n\nMira walked into the kitchen. Tom was waiting.\n\n# The Argument\n\nTom shouted at Mira. He nodded.\n"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1500, "height": 900}); page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(str(e))); page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(URL); page.wait_for_timeout(800); (page.get_by_role("button", name="Open the sample story").click() if page.get_by_role("button", name="Open the sample story").count() else None); page.wait_for_timeout(800)
    ta = page.get_by_label("Chapter text")
    caret = lambda a, b=None: page.evaluate("([a,b]) => { const t = document.querySelector('textarea.hl-input'); t.focus(); t.setSelectionRange(a, b ?? a); t.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true })); }", [a, b]); page.wait_for_timeout(150)
    value = lambda: ta.input_value()
    marks = lambda: page.locator(".hl-back mark").all_inner_texts()

    check("the chapter is an editable textarea", ta.is_editable() and "In a small room" in value())
    check("linked lines are marked underneath", len(marks()) >= 5, str(len(marks())))
    h = page.evaluate("() => [document.querySelector('.hl-back').offsetHeight, document.querySelector('textarea.hl-input').offsetHeight]")
    check("marks layer is exactly as tall as the text", abs(h[0] - h[1]) <= 2, str(h))

    # caret inside a linked line -> that line is the chosen one
    first = value().index("a slightly chubby man")
    caret(first + 5)
    check("caret in a linked line highlights just that line", page.locator(".hl-back mark.on").count() == 1, str(page.locator(".hl-back mark.on").all_inner_texts()))
    caret(value().index("In a small room") + 1) if False else caret(0)
    check("caret in plain text chooses nothing", page.locator(".hl-back mark.on").count() == 0)

    # real keyboard: Home, then Shift+Right x4 selects four characters
    caret(0); page.keyboard.press("Control+Home"); [page.keyboard.press("Shift+ArrowRight") for _ in range(4)]; page.wait_for_timeout(150)
    check("a keyboard selection of new words opens the composer", page.get_by_label("Link the selected line").is_visible())
    page.get_by_label("Link the selected line").get_by_role("button", name="Cancel").click()
    check("cancel closes it", page.get_by_label("Link the selected line").count() == 0)

    # typing inside a linked line keeps the link
    q0 = [m for m in marks() if "slightly chubby" in m][0]
    caret(first + 2); page.keyboard.type("really ")
    check("typed text appears in the textarea", "a really slightly chubby man" in value() or "a really " in value())
    after = marks()
    check("link followed the edit (mark grew, still marked)", any("really" in m for m in after), str([m for m in after if "chubby" in m]))
    check("no other mark was lost", len(after) == len(marks()) and len(after) >= 5)
    # typing outside
    caret(len(value())); page.keyboard.type(" The end.")
    check("typing at the end leaves the marks alone", len(marks()) == len(after))

    # the chapter list is a dropdown under the title: open it, read the rows, close it again
    title_btn = page.locator(".chaptitle")
    def chapters():
        title_btn.click(); rows = [o.inner_text().replace("\n", ". ") for o in page.get_by_role("listbox", name="Chapter list").get_by_role("option").all()]; page.keyboard.press("Escape")
        return rows
    def goto(label):
        title_btn.click(); page.get_by_role("listbox", name="Chapter list").get_by_role("option").filter(has_text=label).first.click(); page.wait_for_timeout(300)

    # chapter strip: new chapter, rename, write
    page.get_by_role("button", name="New chapter").click(); page.wait_for_timeout(200)
    check("new chapter opens, empty", page.get_by_label("Chapter title").input_value() == "Chapter 2" and value() == "")
    page.get_by_label("Chapter title").fill("The Inn")
    ta.click(); page.keyboard.type("Mira poured the tea.\nTom waited.")
    check("the title button shows the new title", title_btn.inner_text().startswith("The Inn"), title_btn.inner_text())

    # import a novel
    page.get_by_role("button", name="Import…").click()
    page.get_by_label("Paste novel").fill(NOVEL)
    check("import preview: two chapters", page.get_by_test_id("preview").locator("input").count() == 2)
    page.get_by_role("button", name="Add 2 chapters").click(); page.wait_for_timeout(300)
    names = chapters()
    check("chapters appended in order", names[-2:] == ["3. The Arrival", "4. The Argument"], str(names))

    # select new words -> composer (docked) -> link an event; caret then finds it
    goto("The Arrival")
    i = value().index("Tom was waiting.")
    caret(i, i + len("Tom was waiting."))
    check("selecting new words opens the composer", page.get_by_label("Link the selected line").is_visible())
    comp = page.get_by_label("Link the selected line")
    comp.get_by_role("button", name="Event", exact=True).click()
    comp.get_by_placeholder("Add a person, place, thing…").fill("Tom"); comp.get_by_role("button", name="Create “Tom” as").click()
    comp.get_by_role("button", name="Link event").click(); page.wait_for_timeout(400)
    check("linked: the words are now marked", "Tom was waiting." in marks(), str(marks()))
    caret(i + 4); page.wait_for_timeout(150)
    check("caret in it chooses that line", page.locator(".hl-back mark.on").count() == 1)
    check("composer is not shown for an existing line", page.get_by_label("Link the selected line").count() == 0)

    # typing inside the new link keeps it
    caret(i + 4); page.keyboard.type("ZZ")
    check("link follows typing in a just-made link", any("ZZ" in m for m in marks()), str(marks()))

    # move + delete
    page.get_by_role("button", name="Move chapter earlier").click(); page.wait_for_timeout(300)
    names = chapters()
    check("chapter moved earlier, its link came with it", "2. The Arrival" in names and "ZZ" in " ".join(marks()), str(names))
    d = page.get_by_role("button", name="Delete chapter"); d.click()
    check("delete asks first and says how many links go", "link" in d.inner_text(), d.inner_text())
    d.click(); page.wait_for_timeout(300)
    names = chapters()
    check("chapter deleted", not any("The Arrival" in n for n in names), str(names))

    # thousands of chapters: one pasted novel, a list that stays small, jumping by number or search
    N = 3000
    big = "".join(f"# Arc {n}: The {'Inn' if n % 100 == 0 else 'Road'}\n\nText of chapter {n}.\n\n" for n in range(1, N + 1))
    page.get_by_role("button", name="Import…").click(); page.evaluate("""(txt) => { const t = document.querySelector('textarea[aria-label="Paste novel"]'); // fill() is slow on 150 KB; this is a paste
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, txt); t.dispatchEvent(new Event('input', { bubbles: true })); }""", big); page.wait_for_timeout(500)
    prev = page.get_by_test_id("preview")
    check("import previews the first 50 only and says so", prev.locator("input").count() == 50 and "2950 more chapters" in prev.inner_text())
    page.get_by_role("button", name=f"Add {N} chapters").click(); page.wait_for_timeout(1500)
    total = len(chapters()) and int(page.locator(".chapnav .muted").inner_text().split()[-1])
    check("all of them were added", total >= N, str(total))
    title_btn.click()
    check("the open list holds a handful of rows, not thousands", 0 < page.get_by_role("listbox", name="Chapter list").get_by_role("option").count() < 30, str(page.get_by_role("listbox", name="Chapter list").get_by_role("option").count()))
    page.get_by_label("Find chapter").fill("Inn"); page.wait_for_timeout(200)
    check("search by title", page.get_by_role("listbox", name="Chapter list").get_by_role("option").count() > 0 and all("Inn" in o for o in page.get_by_role("listbox", name="Chapter list").get_by_role("option").all_inner_texts()) and "31 of" in page.locator(".picker p").inner_text(), page.locator(".picker p").inner_text())
    page.get_by_label("Find chapter").fill("2999"); page.wait_for_timeout(200)
    check("search by number", page.get_by_role("listbox", name="Chapter list").get_by_role("option").first.inner_text().startswith("2999"))
    page.keyboard.press("ArrowDown") if page.get_by_role("listbox", name="Chapter list").get_by_role("option").count() > 1 else None
    page.get_by_label("Find chapter").fill("Arc 1500"); page.wait_for_timeout(200)
    page.keyboard.press("Enter"); page.wait_for_timeout(300)
    check("Enter opens the chosen chapter", "chapter 1500." in value() and page.get_by_label("Chapter number").input_value().isdigit(), value()[:40])
    page.keyboard.press("Escape")
    no = int(page.get_by_label("Chapter number").input_value())
    page.get_by_role("button", name="Next chapter").click(); page.wait_for_timeout(200)
    check("next chapter", int(page.get_by_label("Chapter number").input_value()) == no + 1)
    page.get_by_label("Chapter number").fill("7"); page.get_by_label("Chapter number").press("Enter"); page.wait_for_timeout(300)
    check("typing a number jumps there", "chapter 4." in value() and page.locator(".chaptitle").inner_text().startswith("Arc 4"), value()[:40])
    page.get_by_role("button", name="New chapter").click(); page.wait_for_timeout(300)
    page.get_by_label("Chapter text").click(); page.keyboard.type("# Hand written\nBody.")
    check("a heading in the text names a chapter that still has the placeholder title", title_btn.inner_text().startswith("Hand written"), title_btn.inner_text())

    if SERVER:
        page.wait_for_timeout(800)
        s = page.evaluate("async () => await (await fetch('/api/story')).json()")
        check("server: the edit and the re-anchored quote were saved", "really" in s["chapterList"][0]["text"] and any("really" in (e.get("quote") or "") for e in s["events"]), "")
        check("server: new chapter saved with its title", any(c["title"] == "The Inn" for c in s["chapterList"]))
    else:
        page.reload(); page.wait_for_timeout(1500)
        check("offline reload: your writing is still there", "really" in page.get_by_label("Chapter text").input_value())
    page.screenshot(path=f"{OUT}/write.png")
    check("no page errors", not errors, "; ".join(errors[:3]))
    b.close()
print(f"{sum(results)}/{len(results)} passed"); sys.exit(0 if all(results) else 1)

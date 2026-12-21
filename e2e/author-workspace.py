"""Run against a fresh production client with no story API."""
import os
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv('CHROME', '/usr/bin/chromium'))
    page = browser.new_page(viewport={'width': 1440, 'height': 920})
    page.goto(sys.argv[1])
    command = page.get_by_label('Command')
    command.fill('author')
    command.press('Enter')

    def click(name):
        page.get_by_role('button', name=name, exact=True).first.click()

    def create(name, kind):
        page.get_by_label('Add participant').fill(name)
        page.get_by_label('New entry type').select_option(kind)
        click(f'+ Create “{name}”')

    chapter = page.get_by_label('Chapter text')
    chapter.fill('A messenger arrived at the gate.')
    chapter.press('Control+a')
    click('Link passage to new event')
    create('Messenger', 'character')
    create('Gate', 'location')
    create('Gate', 'location')
    expect(page.locator('.presence')).to_have_count(3)
    click('Save event')
    expect(page.locator('article.now')).to_have_count(1)
    click('Pin event')
    expect(page.locator('.card')).to_contain_text('A messenger arrived at the gate.')
    click('+ Quest')
    page.get_by_label('Quest name').fill('Carry the letter')
    page.get_by_label('Issued by').select_option(index=2)
    page.locator('.questEdit input[type=checkbox]').first.check()
    click('Save event')
    click('＋ Add tile')
    click('Quest board · All systems')
    expect(page.locator('.card')).to_have_count(2)
    click('＋ Pin this quest')
    click('Close Quests')
    click('Close Carry the letter')
    click('＋ Add tile')
    click('Reopen Carry the letter')
    with page.expect_popup() as popup:
        click('Pop out Carry the letter')
    expect(popup.value.locator('h3')).to_have_text('Carry the letter')
    popup.value.get_by_text('Dock', exact=True).click()
    expect(page.locator('.card')).to_have_count(2)
    browser.close()

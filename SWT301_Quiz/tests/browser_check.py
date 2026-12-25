import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

base = "http://127.0.0.1:5000"
bank = {q["id"]: q for q in json.loads(Path("data/questions.json").read_text(encoding="utf-8"))}
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="msedge", headless=True)
    page = browser.new_page(viewport={"width":390,"height":844})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    for _ in range(15):
        page.goto(base)
        page.get_by_role("button", name="Bắt đầu làm bài").click()
        page.wait_for_url("**/quiz")
        expect(page.locator("#grid button")).to_have_count(60)
        state = page.request.get(base + "/api/attempt").json()
        multi = next((i for i,q in enumerate(state["questions"]) if q["type"]=="multiple"), None)
        if multi is not None:
            break
    assert multi is not None
    assert all("correct_answers" not in q for q in state["questions"])
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    expect(page.locator("#prev")).to_be_disabled()
    page.locator("#grid button").nth(59).click()
    expect(page.locator("#next")).to_be_disabled()
    page.locator("#grid button").nth(multi).click()
    q = state["questions"][multi]
    expect(page.locator("#options input")).to_have_count(len(q["options"]))
    for answer in bank[q["id"]]["correct_answers"]:
        page.locator("#options label").filter(has_text=answer).click()
    expect(page.locator("#progressText")).to_have_text("1/60 đã trả lời")
    page.reload()
    expect(page.locator("#question")).to_have_text(f"Question {multi+1}/60")
    expect(page.locator("#options input:checked")).to_have_count(len(bank[q["id"]]["correct_answers"]))
    page.locator("#enlarge").click()
    expect(page.locator("#zoom")).to_be_visible()
    page.locator("#zoom button").click()
    single = next(i for i,item in enumerate(state["questions"]) if item["type"]=="single")
    page.locator("#grid button").nth(single).click()
    item = state["questions"][single]
    wrong = next(a for a in item["options"] if a not in bank[item["id"]]["correct_answers"])
    page.locator("#options label").filter(has_text=wrong).click()
    page.locator("#submit").click()
    expect(page.locator("#confirmText")).to_contain_text("58")
    page.get_by_role("button",name="Xác nhận nộp bài").click()
    page.wait_for_url("**/result")
    expect(page.locator("#score")).to_have_text("0.17 / 10")
    page.locator("#filter").select_option("correct")
    expect(page.locator("#grid button")).to_have_count(1)
    expect(page.locator("#review")).to_contain_text("Correct")
    page.locator("#filter").select_option("unanswered")
    expect(page.locator("#grid button")).to_have_count(58)
    page.get_by_role("button",name="Ôn lại câu sai").click()
    page.wait_for_url("**/quiz")
    expect(page.locator("#grid button")).to_have_count(1)
    page.goto(base)
    expect(page.locator("#history")).to_contain_text("0.17/10")
    page.goto("http://127.0.0.1:5001")
    expect(page.locator("#page option").first).to_be_attached()
    expect(page.locator("#original")).to_have_attribute("src", __import__("re").compile("/original/"))
    assert not errors, errors
    print("Edge mobile browser flow passed")

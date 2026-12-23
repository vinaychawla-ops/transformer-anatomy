"""Dev-only visual check: render the page and click through it.
Requires: pip install playwright && playwright install chromium
Usage: python tests/screenshot.py [out.png]
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
out = sys.argv[1] if len(sys.argv) > 1 else "screenshot.png"
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 1000})
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((root / "index.html").as_uri())
    page.wait_for_timeout(1200)
    assert page.inner_text("#verdict") == "STEP-UP ×2.00", page.inner_text("#verdict")
    page.click("[data-preset='up']")
    assert page.inner_text("#vsOut") == "400 kV", page.inner_text("#vsOut")
    page.click("[data-preset='down']")
    assert page.inner_text("#vsOut") == "230 V", page.inner_text("#vsOut")
    assert "STEP-DOWN" in page.inner_text("#verdict")
    page.click("[data-preset='demo']")
    page.click("#sendAgain")
    page.wait_for_timeout(3800)
    assert "HOUSE" in page.inner_text("#jrStage"), page.inner_text("#jrStage")
    page.screenshot(path=out, full_page=True)
    browser.close()
assert not errors, errors
print("browser check ok ->", out)

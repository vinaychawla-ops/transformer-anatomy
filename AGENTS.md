# AGENTS.md

Interactive transformer explainer. Static site, no build step, no dependencies.

- `model.js` holds all maths and stage data as pure functions. Keep it DOM-free;
  it is loaded as a classic script in the browser and required by Node tests.
- `app.js` draws both SVG figures and wires interaction. Do not put formulas here.
- Classic scripts only (no ES modules) so `index.html` works from `file://`.
- Verify before handing back: `node tests/model.test.mjs`, `node --check app.js`,
  and a real browser render of both figures (hover, click, presets, sliders).
- Sequence agreed with Vin: local validation first, then public GitHub repo,
  then Modal deploy (`modal_app.py`, `copy=True` so redeploys never go stale).
- Original artwork only. Inspired by wheresryan22/anatomy; do not copy its
  kit, examples, or assets into this repo.

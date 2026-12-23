# Transformer Anatomy

An interactive, isometric explainer for step-up and step-down transformers,
in the spirit of the [Anatomy](https://github.com/wheresryan22/anatomy) agent
skill. All artwork and code here are original.

**Live:** https://chawlavinay--transformer-anatomy-serve.us-east.modal.run/

**Fig. 1 — Inside a transformer.** The electric side (primary and secondary
coils) and the magnetic side (changing flux Φ in a laminated iron core), with
live controls for turns, input voltage, and power:

- `Vs / Vp = Ns / Np` — voltage follows turns
- `Vp × Ip ≈ Vs × Is` — power is (nearly) kept, so current moves the other way

![Transformer Anatomy screenshot](screenshot.png)

Presets: bench demo 230 V → 460 V, grid step-up 20 kV → 400 kV,
street step-down 11 kV → 230 V.

**Fig. 2 — From power station to plug.** Hover or tap to move the power along
the chain **20 kV → 400 kV → 132 kV → 33 kV → 11 kV → 230 V**. Each stage
shows the current for the same power (at 400 kV it is 0.05× the generator
current, so wire heat loss `I²R` falls to 1/400).

## Run it locally (Windows, VS Code)

No build step and no dependencies. Either:

1. Open this folder in VS Code and open `index.html` in your browser, or
2. Serve it (nicer for editing):

   ```powershell
   py -m http.server 8000
   ```

   Then open <http://localhost:8000>. Stop the server with `Ctrl+C`.

## Files

| File | What it is |
|---|---|
| `index.html` | The page: both figures, controls, and explanations |
| `styles.css` | Dark isometric-card styling |
| `model.js` | Pure transformer maths + the journey stages (no DOM) |
| `app.js` | SVG drawing and interaction |
| `tests/model.test.mjs` | Node tests for the model |
| `tests/screenshot.py` | Optional Playwright browser check + screenshot |
| `screenshot.png` | Verified desktop render |
| `modal_app.py` | Modal hosting (`transformer-anatomy` app, `serve` function) |

## Tests

```powershell
node tests/model.test.mjs
node --check app.js
node --check model.js
```

## Host on Modal

Deployed as Modal app `transformer-anatomy`, function `serve`.
To redeploy after a change:

```powershell
pip install modal
modal deploy modal_app.py
```

## Notes

- Coil loop counts in Fig. 1 are schematic, not to scale.
- Currents in Fig. 2 compare the same power at each stage; in a real network
  the power splits to many homes on the way.
- Ideal-transformer maths; real units are 98–99% efficient.

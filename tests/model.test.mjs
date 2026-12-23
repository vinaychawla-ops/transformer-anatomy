import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const M = require("../model.js");

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log("ok - " + name);
}
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

check("step-up: 230 V, 100:200 turns gives 460 V, half the current", () => {
  const r = M.transformer({ np: 100, ns: 200, vp: 230, power: 1000 });
  assert.equal(r.vs, 460);
  assert.equal(r.kind, "step-up");
  assert.ok(near(r.ip, 1000 / 230));
  assert.ok(near(r.is, r.ip / 2));
});

check("grid step-up preset: 20 kV to 400 kV", () => {
  const p = M.PRESETS.up;
  const r = M.transformer(p);
  assert.equal(r.vs, 400000);
  assert.equal(r.ratio, 20);
});

check("street step-down preset: 11 kV to about 230 V", () => {
  const r = M.transformer(M.PRESETS.down);
  assert.ok(Math.abs(r.vs - 230) < 1, "vs=" + r.vs);
  assert.equal(r.kind, "step-down");
});

check("power is conserved: Vp*Ip = Vs*Is", () => {
  for (const p of Object.values(M.PRESETS)) {
    const r = M.transformer(p);
    assert.ok(near(r.vp * r.ip, r.power, 1e-6));
    assert.ok(near(r.vs * r.is, r.power, 1e-6));
  }
});

check("1:1 is isolation, not step-up or step-down", () => {
  const r = M.transformer({ np: 100, ns: 100, vp: 230, power: 500 });
  assert.equal(r.kind, "isolation (1:1)");
  assert.equal(r.vs, 230);
});

check("bad input is rejected", () => {
  assert.throws(() => M.transformer({ np: 0, ns: 10, vp: 230, power: 1 }), RangeError);
  assert.throws(() => M.transformer({ np: 10, ns: 10, vp: -1, power: 1 }), RangeError);
});

check("journey chain matches the reference figure", () => {
  assert.deepEqual(M.STAGES.map((s) => s.kv), [20, 400, 400, 132, 33, 11, 0.23]);
  assert.equal(M.STAGES.at(-1).label, "230 V");
});

check("at 400 kV current is 0.05x and loss is 1/400 for the same power", () => {
  const pylons = M.STAGES.find((s) => s.id === "pylons");
  assert.ok(near(pylons.currentRatio, 0.05));
  assert.ok(near(pylons.lossRatio, 1 / 400));
});

check("voltage formatting", () => {
  assert.equal(M.formatVolts(400000), "400 kV");
  assert.equal(M.formatVolts(11000), "11 kV");
  assert.equal(M.formatVolts(230), "230 V");
});

console.log("\n" + passed + " tests passed");

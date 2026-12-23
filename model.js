/*
 * Transformer model — pure functions, no DOM.
 * Loaded as a classic script in the browser (window.TransformerModel)
 * and required by the Node tests (module.exports).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TransformerModel = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* Vs / Vp = Ns / Np ;  Vp*Ip = Vs*Is = P (ideal transformer) */
  function transformer(input) {
    var np = input.np, ns = input.ns, vp = input.vp, power = input.power;
    if (!(np > 0) || !(ns > 0) || !(vp > 0) || !(power >= 0)) {
      throw new RangeError("turns and voltage must be positive, power non-negative");
    }
    var ratio = ns / np;
    var vs = vp * ratio;
    return {
      np: np, ns: ns, vp: vp, power: power,
      ratio: ratio,
      vs: vs,
      ip: power / vp,
      is: power / vs,
      kind: ratio > 1.0001 ? "step-up" : ratio < 0.9999 ? "step-down" : "isolation (1:1)"
    };
  }

  /*
   * The journey chain, as in the reference figure.
   * currentRatio: current for the SAME power, relative to the generator
   * (I = P/V, so the ratio is 20 kV / V). lossRatio = currentRatio^2
   * for the same wire resistance (P_loss = I^2 R).
   */
  var GENERATOR_KV = 20;
  var STAGES = [
    { id: "generator", name: "POWER STATION GENERATOR", kv: 20, x: 215, y: 300,
      note: "The generator makes power at about 20 kV. That is already high — but not high enough for a long journey." },
    { id: "stepup", name: "STEP-UP TRANSFORMER", kv: 400, x: 360, y: 268,
      note: "Turns ratio 20:1. Voltage ×20, so current ÷20 for the same power." },
    { id: "pylons", name: "TRANSMISSION PYLONS", kv: 400, x: 610, y: 218,
      note: "Same power, current = 0.05 × generator current. Heat loss in the wires falls to 1/400." },
    { id: "grid", name: "GRID SUBSTATION", kv: 132, x: 880, y: 250,
      note: "First step down: 400 kV → 132 kV to cross a region. Current rises as voltage falls — power is kept." },
    { id: "town", name: "TOWN SUBSTATIONS", kv: 33, x: 985, y: 282,
      note: "132 kV → 33 kV, then 33 kV → 11 kV for streets and villages. Each step trades voltage for safety." },
    { id: "street", name: "STREET / POLE TRANSFORMER", kv: 11, x: 1036, y: 312,
      note: "11 kV arrives on the pole outside. One last transformer does the final, biggest-ratio step down." },
    { id: "house", name: "HOUSE", kv: 0.23, x: 1119, y: 345,
      note: "230 V at the plug. In a real network the power has split to thousands of homes on the way — no single house draws the full current." }
  ].map(function (s) {
    s.currentRatio = GENERATOR_KV / s.kv;
    s.lossRatio = s.currentRatio * s.currentRatio;
    s.label = s.kv >= 1 ? s.kv + " kV" : Math.round(s.kv * 1000) + " V";
    return s;
  });

  var PRESETS = {
    demo: { np: 100, ns: 200, vp: 230, power: 1000 },
    up:   { np: 50, ns: 1000, vp: 20000, power: 100000 },
    down: { np: 478, ns: 10, vp: 11000, power: 10000 }
  };

  function formatVolts(v) {
    if (v >= 1000) return trim(v / 1000) + " kV";
    if (v >= 100) return Math.round(v) + " V";
    return trim(v) + " V";
  }
  function formatAmps(a) {
    if (a >= 100) return Math.round(a) + " A";
    if (a >= 10) return a.toFixed(1) + " A";
    return a.toFixed(2) + " A";
  }
  function trim(n) {
    return (Math.round(n * 100) / 100).toString();
  }

  return {
    transformer: transformer,
    STAGES: STAGES,
    PRESETS: PRESETS,
    GENERATOR_KV: GENERATOR_KV,
    formatVolts: formatVolts,
    formatAmps: formatAmps
  };
});

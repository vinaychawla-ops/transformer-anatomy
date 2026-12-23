"use strict";
/* Transformer Anatomy — drawing + interaction. Model maths lives in model.js. */
const M = window.TransformerModel;
const $ = (id) => document.getElementById(id);
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const SVGNS = "http://www.w3.org/2000/svg";

function el(name, attrs, parent) {
  const node = document.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}
function text(parent, x, y, str, cls, anchor) {
  const t = el("text", { x, y, class: cls || "svg-small", "text-anchor": anchor || "middle" }, parent);
  t.textContent = str;
  return t;
}

/* ================= Fig. 1 : coils, waves, flux ================= */

function drawCoil(group, cx, turns, fill) {
  group.innerHTML = "";
  // Schematic loop count: grows with turns, capped so the drawing stays legible.
  const loops = Math.max(4, Math.min(18, Math.round(3 + Math.sqrt(turns))));
  const top = 182, bottom = 348, step = (bottom - top) / loops;
  for (let i = 0; i < loops; i++) {
    const y = top + i * step;
    el("rect", { x: cx - 48, y, width: 96, height: Math.max(6, step * 0.62), rx: 6,
                 fill, stroke: "#2a1608", "stroke-width": 1 }, group);
    el("rect", { x: cx - 48, y, width: 96, height: 2.5, rx: 1.2, fill: "#ffffff", opacity: .22 }, group);
  }
  const title = el("title", {}, group);
  title.textContent = turns + " turns (drawing is schematic, not to scale)";
}

function sinePath(x0, x1, yMid, amp, cycles) {
  let d = "";
  for (let i = 0; i <= 90; i++) {
    const t = i / 90, x = x0 + (x1 - x0) * t;
    const y = yMid - Math.sin(t * cycles * Math.PI * 2) * amp;
    d += (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return d;
}

const controls = { np: $("np"), ns: $("ns"), vp: $("vp"), power: $("power") };

function renderTransformer() {
  const input = {
    np: +controls.np.value, ns: +controls.ns.value,
    vp: +controls.vp.value, power: +controls.power.value
  };
  const r = M.transformer(input);

  drawCoil($("primaryCoil"), 286, r.np, "url(#copper)");
  drawCoil($("secondaryCoil"), 474, r.ns, "url(#copper2)");

  const ampIn = 26;
  const ampOut = Math.max(7, Math.min(44, 26 * Math.sqrt(r.ratio)));
  $("waveIn").setAttribute("d", sinePath(66, 234, 262, ampIn, 2));
  $("waveOut").setAttribute("d", sinePath(526, 694, 262, ampOut, 2));

  $("vpLabel").textContent = M.formatVolts(r.vp) + " AC";
  $("vsLabel").textContent = M.formatVolts(r.vs) + " AC";
  $("npLabel").textContent = "Np = " + r.np + " turns";
  $("nsLabel").textContent = "Ns = " + r.ns + " turns";

  $("npOut").textContent = r.np;
  $("nsOut").textContent = r.ns;
  $("vpOut").textContent = M.formatVolts(r.vp);
  $("pOut").textContent = r.power >= 1000 ? (r.power / 1000) + " kW" : r.power + " W";
  $("vsOut").textContent = M.formatVolts(r.vs);
  $("ipOut").textContent = M.formatAmps(r.ip);
  $("isOut").textContent = M.formatAmps(r.is);
  $("ratioOut").textContent = r.ratio.toFixed(2) + " : 1";

  const verdict = $("verdict");
  if (r.kind === "step-up") {
    verdict.textContent = "STEP-UP ×" + r.ratio.toFixed(2);
    verdict.classList.remove("down");
  } else if (r.kind === "step-down") {
    verdict.textContent = "STEP-DOWN ÷" + (1 / r.ratio).toFixed(2);
    verdict.classList.add("down");
  } else {
    verdict.textContent = "ISOLATION 1 : 1";
    verdict.classList.add("down");
  }
}

for (const input of Object.values(controls)) {
  input.addEventListener("input", () => {
    document.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("active"));
    renderTransformer();
  });
}
document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const p = M.PRESETS[btn.dataset.preset];
    controls.np.value = p.np; controls.ns.value = p.ns;
    controls.vp.value = p.vp; controls.power.value = p.power;
    document.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b === btn));
    renderTransformer();
  });
});
renderTransformer();

/* flux dot travelling round the core */
(function fluxLoop() {
  const path = $("fluxPath"), dot = $("fluxDot");
  const len = path.getTotalLength();
  if (reduced) { const p = path.getPointAtLength(len * 0.12); dot.setAttribute("cx", p.x); dot.setAttribute("cy", p.y); return; }
  const start = performance.now();
  (function frame(now) {
    const t = ((now - start) / 2600) % 1;
    const p = path.getPointAtLength(t * len);
    dot.setAttribute("cx", p.x); dot.setAttribute("cy", p.y);
    requestAnimationFrame(frame);
  })(start);
})();

/* ================= Fig. 2 : the journey ================= */

const scene = $("scene");
const INK = "#c9d1dc", FAINT = "#5b6472", DARK = "#171a20", MID = "#232833";

function box(x, y, w, h, d, fill) {
  d = d || 16; fill = fill || DARK;
  const g = el("g", { stroke: INK, "stroke-width": 1.1 }, scene);
  el("polygon", { points: `${x},${y - h} ${x + d},${y - h - d * .62} ${x + w + d},${y - h - d * .62} ${x + w},${y - h}`, fill: MID }, g);
  el("polygon", { points: `${x + w},${y - h} ${x + w + d},${y - h - d * .62} ${x + w + d},${y - d * .62} ${x + w},${y}`, fill: "#101216" }, g);
  el("rect", { x, y: y - h, width: w, height: h, fill }, g);
  return g;
}
function line(x1, y1, x2, y2, stroke, w, dash) {
  return el("line", { x1, y1, x2, y2, stroke: stroke || INK, "stroke-width": w || 1.1,
                      ...(dash ? { "stroke-dasharray": dash } : {}) }, scene);
}
function wire(x1, y1, x2, y2, sag) {
  const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + (sag || 26);
  el("path", { d: `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`, fill: "none", stroke: FAINT, "stroke-width": 1.2 }, scene);
}
function tree(x, y, r) {
  line(x, y, x, y - r, FAINT, 1.4);
  el("circle", { cx: x, cy: y - r - 6, r: r * .62, fill: "#12151b", stroke: FAINT }, scene);
}
function bushing(x, y, h) {
  line(x, y, x, y - h, INK, 1.6);
  for (let i = 1; i <= 3; i++) line(x - 5, y - (h * i) / 4, x + 5, y - (h * i) / 4, INK, 1.4);
  el("circle", { cx: x, cy: y - h, r: 2.6, fill: "#facc15", stroke: "none" }, scene);
}
function transformerTank(x, y, w, h, bushings) {
  box(x, y, w, h, 14);
  for (let i = 1; i < 6; i++) line(x + (w * i) / 6, y - h + 5, x + (w * i) / 6, y - 4, FAINT, 1);
  for (let i = 0; i < bushings; i++) bushing(x + 12 + i * ((w - 20) / Math.max(1, bushings - 1)), y - h - 8, 26);
}
function pylon(cx, baseY, h, w) {
  const topY = baseY - h, waistY = baseY - h * .58, waistW = w * .34;
  const g = el("g", { stroke: INK, "stroke-width": 1.2, fill: "none" }, scene);
  const L = (x1, y1, x2, y2) => el("line", { x1, y1, x2, y2 }, g);
  L(cx - w / 2, baseY, cx - waistW / 2, waistY); L(cx + w / 2, baseY, cx + waistW / 2, waistY);
  L(cx - waistW / 2, waistY, cx, topY); L(cx + waistW / 2, waistY, cx, topY);
  for (let i = 1; i <= 4; i++) {           // lattice
    const t0 = (i - 1) / 4, t1 = i / 4;
    const y0 = baseY - (baseY - waistY) * t0, y1 = baseY - (baseY - waistY) * t1;
    const w0 = w + (waistW - w) * t0, w1 = w + (waistW - w) * t1;
    L(cx - w0 / 2, y0, cx + w1 / 2, y1); L(cx + w0 / 2, y0, cx - w1 / 2, y1);
    L(cx - w1 / 2, y1, cx + w1 / 2, y1);
  }
  const arms = [[.96, 1.05], [.86, 1.25], [.76, 1.05]];   // [height frac, width frac]
  const tips = [];
  for (const [hf, wf] of arms) {
    const y = baseY - h * hf, half = (w * wf) / 2;
    L(cx - half, y, cx + half, y);
    L(cx, y - 12, cx - half, y); L(cx, y - 12, cx + half, y);
    tips.push([cx - half, y + 7], [cx + half, y + 7]);
    line(cx - half, y, cx - half, y + 7, INK, 1.1); line(cx + half, y, cx + half, y + 7, INK, 1.1);
  }
  return tips;
}

/* --- power station --- */
(function powerStation() {
  // cooling tower
  el("path", { d: "M128 318 C138 262 146 238 150 214 L196 214 C200 238 208 262 218 318 Z",
               fill: DARK, stroke: INK, "stroke-width": 1.2 }, scene);
  el("ellipse", { cx: 173, cy: 214, rx: 23, ry: 6.5, fill: "#0c0e12", stroke: INK }, scene);
  el("path", { d: "M160 200 q6 -14 -2 -24 M180 202 q8 -16 0 -28", fill: "none", stroke: FAINT, "stroke-width": 1.6, opacity: .7 }, scene);
  // turbine hall + generator cylinder
  box(222, 322, 96, 44, 20);
  el("rect", { x: 118, y: 322, width: 92, height: 26, rx: 13, fill: MID, stroke: INK }, scene);
  for (let i = 1; i < 5; i++) line(118 + i * 18, 323, 118 + i * 18, 347, FAINT, 1);
  // chimney
  el("rect", { x: 336, y: 168, width: 13, height: 140, fill: DARK, stroke: INK }, scene);
  line(336, 182, 349, 182, FAINT, 1);
  box(292, 308, 44, 66, 14);                       // boiler house
  text(scene, 215, 372, "POWER STATION", "svg-small");
  text(scene, 215, 390, "20 kV", "svg-value");
})();

/* --- step-up transformer --- */
transformerTank(372, 300, 62, 40, 3);
text(scene, 403, 330, "STEP-UP", "svg-small");
text(scene, 403, 348, "20→400 kV", "svg-small");

/* --- pylons + wires --- */
const p1 = pylon(520, 292, 168, 74);
const p2 = pylon(672, 272, 158, 70);
const p3 = pylon(812, 292, 148, 66);
for (let i = 0; i < 6; i++) {
  wire(448, 238 + (i % 3) * 8, p1[i][0], p1[i][1], 20);
  wire(p1[i][0], p1[i][1], p2[i][0], p2[i][1], 30);
  wire(p2[i][0], p2[i][1], p3[i][0], p3[i][1], 30);
  wire(p3[i][0], p3[i][1], 884, 238 + (i % 3) * 7, 18);
}
text(scene, 666, 330, "400 kV", "svg-value");
tree(470, 348, 22); tree(592, 338, 18); tree(742, 322, 20); tree(858, 352, 17);

/* road crossing the slab */
el("path", { d: "M690 402 L872 268", stroke: FAINT, "stroke-width": 10, opacity: .18 }, scene);
el("path", { d: "M690 402 L872 268", stroke: FAINT, "stroke-width": 1.4, "stroke-dasharray": "9 8", opacity: .8 }, scene);

/* --- substations, fenced --- */
(function substation() {
  const fence = [[852, 318], [1032, 252], [1086, 292], [906, 366]];
  el("polygon", { points: fence.map(p => p.join(",")).join(" "), fill: "none", stroke: FAINT, "stroke-dasharray": "4 4" }, scene);
  transformerTank(880, 306, 56, 36, 3);
  transformerTank(952, 292, 48, 32, 3);
  transformerTank(1012, 306, 40, 27, 2);
  text(scene, 908, 336, "400→132", "svg-small");
  text(scene, 976, 320, "132→33", "svg-small");
  text(scene, 1032, 332, "33→11 kV", "svg-small");
})();

/* --- pole transformer + house --- */
(function house() {
  line(1036, 356, 1036, 262, INK, 2.4);
  line(1012, 276, 1060, 276, INK, 2);
  el("rect", { x: 1042, y: 284, width: 20, height: 30, rx: 5, fill: MID, stroke: INK }, scene);
  bushing(1047, 284, 12); bushing(1057, 284, 12);
  wire(1000, 282, 1014, 278, 12); wire(1020, 290, 1058, 278, 12);
  wire(1052, 314, 1092, 330, 10);

  box(1080, 398, 78, 52, 20, "#14171d");
  el("polygon", { points: "1072,346 1119,316 1166,346", fill: "#1d212a", stroke: INK, "stroke-width": 1.2 }, scene);
  el("polygon", { points: "1119,316 1139,304 1186,334 1166,346", fill: "#12151b", stroke: INK }, scene);
  el("rect", { x: 1144, y: 300, width: 11, height: 30, fill: DARK, stroke: INK }, scene);
  for (const [wx, wy] of [[1092, 360], [1118, 360], [1092, 382], [1136, 382]]) {
    el("rect", { x: wx, y: wy, width: 15, height: 13, fill: "#facc15", opacity: .88, stroke: INK }, scene);
  }
  el("rect", { x: 1118, y: 378, width: 14, height: 20, fill: "#0c0e12", stroke: INK }, scene);
  text(scene, 1119, 428, "HOUSE · 230 V", "svg-small");
})();

/* ================= stage selection + pulse ================= */

const stages = M.STAGES;
const path = $("powerPath"), pulse = $("pulse"), glow = $("pulseGlow");
const pathLen = path.getTotalLength();

function lengthAtStage(stage) {
  let best = 0, bestD = Infinity;
  for (let l = 0; l <= pathLen; l += 4) {
    const p = path.getPointAtLength(l);
    const d = (p.x - stage.x) ** 2 + (p.y - stage.y) ** 2;
    if (d < bestD) { bestD = d; best = l; }
  }
  return best;
}
stages.forEach((s) => { s.len = lengthAtStage(s); });
stages.sort((a, b) => a.len - b.len);

function placePulse(len) {
  const p = path.getPointAtLength(Math.max(0, Math.min(pathLen, len)));
  pulse.setAttribute("cx", p.x); pulse.setAttribute("cy", p.y);
  glow.setAttribute("cx", p.x); glow.setAttribute("cy", p.y);
}
let pulseAnim = null;
function animatePulse(toLen, ms, onProgress) {
  if (pulseAnim) cancelAnimationFrame(pulseAnim);
  if (reduced || ms === 0) { placePulse(toLen); if (onProgress) onProgress(toLen); return; }
  const from = currentLen, start = performance.now();
  const frame = (now) => {
    const t = Math.min(1, (now - start) / ms);
    const eased = 1 - Math.pow(1 - t, 3);
    currentLen = from + (toLen - from) * eased;
    placePulse(currentLen);
    if (onProgress) onProgress(currentLen);
    if (t < 1) pulseAnim = requestAnimationFrame(frame);
  };
  pulseAnim = requestAnimationFrame(frame);
}
let currentLen = 0;

const CHAIN = [20, 400, 132, 33, 11, 0.23];
let selected = null;

function selectStage(stage, movePulse) {
  selected = stage;
  $("jrStage").textContent = stage.name + " · " + stage.label;
  $("jrChain").innerHTML = CHAIN.map((kv) => {
    const label = kv >= 1 ? kv + " kV" : Math.round(kv * 1000) + " V";
    return kv === stage.kv ? "<strong>" + label + "</strong>" : label;
  }).join(" › ");
  const fmt = (n) => n >= 10 ? n.toFixed(1) : n >= 0.01 ? n.toFixed(2) : n.toFixed(4);
  $("jrNote").textContent = stage.id === "house"
    ? stage.note
    : stage.note + "  Current for the same power: ×" + fmt(stage.currentRatio) +
      " vs the generator · wire heat loss ×" + fmt(stage.lossRatio) + ".";
  document.querySelectorAll("#stageBar button").forEach((b) =>
    b.classList.toggle("active", b.dataset.stage === stage.id));
  if (movePulse) animatePulse(stage.len, 850);
}

/* stage buttons */
const bar = $("stageBar");
for (const stage of stages) {
  const b = document.createElement("button");
  b.type = "button"; b.dataset.stage = stage.id;
  const SHORT = {generator:"GENERATOR",stepup:"STEP-UP",pylons:"PYLONS",grid:"GRID",town:"TOWN",street:"STREET",house:"HOUSE"};
  b.innerHTML = SHORT[stage.id] + "<br><span>" + stage.label + "</span>";
  b.title = stage.name + " · " + stage.label;
  b.addEventListener("mouseenter", () => selectStage(stage, true));
  b.addEventListener("focus", () => selectStage(stage, true));
  b.addEventListener("click", () => { currentLen = 0; placePulse(0); selectStage(stage, true); });
  bar.appendChild(b);
}

/* hover zones on the drawing itself */
const labelLayer = $("stageLabels");
for (const stage of stages) {
  const g = el("g", { class: "stage-hit", tabindex: "0", role: "button",
                      "aria-label": stage.name + ", " + stage.label }, labelLayer);
  el("circle", { cx: stage.x, cy: stage.y - 34, r: 52, fill: "transparent" }, g);
  el("circle", { cx: stage.x, cy: stage.y - 34, r: 30, fill: "none",
                 stroke: "#facc15", "stroke-width": 1.4, class: "hit-ring" }, g);
  g.addEventListener("mouseenter", () => selectStage(stage, true));
  g.addEventListener("focus", () => selectStage(stage, true));
  g.addEventListener("click", () => { currentLen = 0; placePulse(0); selectStage(stage, true); });
  g.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); currentLen = 0; selectStage(stage, true); }
  });
}

$("sendAgain").addEventListener("click", () => {
  currentLen = 0; placePulse(0);
  animatePulse(pathLen, 3400, (len) => {
    let nearest = stages[0];
    for (const s of stages) if (s.len <= len + 6) nearest = s;
    if (nearest !== selected) selectStage(nearest, false);
  });
});

/* start on the pylons, as in the reference figure */
placePulse(0);
selectStage(stages.find((s) => s.id === "pylons"), true);

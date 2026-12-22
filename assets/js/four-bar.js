// Four-bar linkage calculator.
// O2 is at (0, 0) and O4 at (d, 0). The input link a turns about O2 and the output link c about O4.

import { $, DEG, FONT, buildFields, css, download, dxfText, plot, setup } from "./calc-tools.js?v=202612222343";
import { initTabs } from "./site.js?v=202612222343";

// ---------------------------------------------------------------- inputs
const P = {};
const mm = (id, label, min, max, value) => ({ id, label, min, max, step: 0.01, value });
const linkFields = [
  mm("a", "Input link, a", 1, 150, 7.46),
  mm("b", "Coupler, b", 1, 150, 35),
  mm("c", "Output link, c", 1, 150, 6.4),
  mm("d", "Fixed link, d", 1, 150, 37.58)
];
const rangeFields = [
  { id: "from", label: "Start (deg)", min: -360, max: 360, step: 0.1, value: 107.4 },
  { id: "to", label: "End (deg)", min: -360, max: 360, step: 0.1, value: 12.4 }
];
const pointFields = [mm("p", "Along the coupler", -150, 150, 17.5), mm("s", "To the side of it", -150, 150, 0)];
const barFields = [
  { id: "width", label: "Bar width", min: 2, max: 40, step: 0.1, value: 6 },
  { id: "hole", label: "Pin hole diameter", min: 0.5, max: 20, step: 0.1, value: 1.5 }
];
const presets = [
  {
    name: "My finger, middle joint", crossed: true, v: { a: 7.46, b: 35, c: 6.4, d: 37.58, from: 107.4, to: 12.4, p: 17.5, s: 0 },
    note: "The knuckle bends 95\u00b0 and this linkage curls the middle joint 110\u00b0. It is drawn from the bone between them, so the input turns backwards as the finger closes."
  },
  {
    name: "My finger, end joint", crossed: true, v: { a: 6.4, b: 20, c: 7, d: 22.14, from: 105, to: -5, p: 10, s: 0 },
    note: "The next linkage along: as the middle joint curls 110\u00b0, this one curls the fingertip about 92\u00b0. The link lengths are from the CAD, but the start angle here is my estimate."
  },
  {
    name: "Crank and rocker", crossed: false, v: { a: 20, b: 60, c: 45, d: 60, from: 0, to: 360, p: 30, s: 20 },
    note: "The input goes round and round while the output swings back and forth, like a windscreen wiper."
  },
  {
    name: "Straight line (Hoeken)", crossed: false, v: { a: 15, b: 37.5, c: 37.5, d: 30, from: 0, to: 360, p: 75, s: 0 },
    note: "The end of the long coupler runs along an almost straight line for half of each turn. Walking robots use it for their legs."
  },
  {
    name: "Drag link", crossed: false, v: { a: 45, b: 40, c: 50, d: 20, from: 0, to: 360, p: 20, s: 0 },
    note: "The fixed link is the shortest, so the input and the output both turn all the way round, at uneven speeds."
  },
  {
    name: "Parallel links", crossed: false, v: { a: 25, b: 60, c: 25, d: 60, from: 20, to: 160, p: 30, s: 20 },
    note: "Opposite links are equal, so the coupler never tilts. Desk lamps and lifting tables work this way."
  }
];
const crossedBox = $("crossed"), groundBox = $("with-ground");
const changed = () => { markPreset(null); update(); };
const setters = {
  ...buildFields($("link-inputs"), linkFields, P, changed),
  ...buildFields($("range-inputs"), rangeFields, P, changed),
  ...buildFields($("point-inputs"), pointFields, P, changed),
  ...buildFields($("bar-inputs"), barFields, P, () => update())
};
crossedBox.addEventListener("change", changed);
groundBox.addEventListener("change", () => update());

function markPreset(index) {
  document.querySelectorAll("#presets button").forEach((b, i) => b.classList.toggle("is-active", i === index));
  $("preset-note").textContent = index === null ? "" : presets[index].note;
}
function usePreset(index) {
  const preset = presets[index];
  Object.entries(preset.v).forEach(([k, v]) => setters[k](v));
  crossedBox.checked = preset.crossed;
  markPreset(index);
  at = 0;
  $("position").value = 0;
}
presets.forEach((preset, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = preset.name;
  b.addEventListener("click", () => { usePreset(i); update(); });
  $("presets").appendChild(b);
});

// ---------------------------------------------------------------- geometry
const STEPS = 720;
let samples = [], at = 0, ways = 1;

function solve(q2) {
  const { a, b, c, d } = P;
  const A = [a * Math.cos(q2), a * Math.sin(q2)];
  const dx = d - A[0], dy = -A[1], e = Math.hypot(dx, dy);
  if (e < 1e-9 || e > b + c + 1e-9 || e < Math.abs(b - c) - 1e-9) return null;
  const k = (b * b - c * c + e * e) / (2 * e), h = Math.sqrt(Math.max(0, b * b - k * k)) * (crossedBox.checked ? -1 : 1);
  const u = [dx / e, dy / e];
  const B = [A[0] + k * u[0] - h * u[1], A[1] + k * u[1] + h * u[0]];
  const q3 = Math.atan2(B[1] - A[1], B[0] - A[0]), q4 = Math.atan2(B[1], B[0] - d);
  const m = Math.acos(Math.max(-1, Math.min(1, (b * b + c * c - e * e) / (2 * b * c))));
  const cos = Math.cos(q3), sin = Math.sin(q3);
  return {
    q2, q3, q4, A, B,
    C: [A[0] + P.p * cos - P.s * sin, A[1] + P.p * sin + P.s * cos],
    m: Math.min(m, Math.PI - m),
    ratio: (a * Math.sin(q2 - q3)) / (c * Math.sin(q4 - q3))
  };
}

// Every position from the start angle to the end angle, or until the links stop reaching.
function sweep() {
  const from = P.from / DEG, to = P.to / DEG, list = [];
  let turned = 0, before = null;
  for (let i = 0; i <= STEPS; i++) {
    const now = solve(from + ((to - from) * i) / STEPS);
    if (!now) break;
    if (before) {
      let step = now.q4 - before.q4;
      step -= 2 * Math.PI * Math.round(step / (2 * Math.PI));
      turned += step;
    }
    now.input = (now.q2 - from) * DEG;
    now.output = turned * DEG;
    list.push(now);
    before = now;
  }
  return list;
}

function linkageType() {
  const { a, b, c, d } = P, sorted = [a, b, c, d].sort((x, y) => x - y);
  const spare = sorted[1] + sorted[2] - sorted[0] - sorted[3];
  if (Math.abs(spare) < 1e-6) return ["Change point", "It can lie flat, then go either way"];
  if (spare < 0) return ["Triple rocker", "No link can turn all the way round"];
  if (sorted[0] === d) return ["Double crank", "Input and output both turn all the way"];
  if (sorted[0] === a) return ["Crank and rocker", "The input turns all the way, the output swings"];
  if (sorted[0] === c) return ["Rocker and crank", "The input swings, the output can turn all the way"];
  return ["Double rocker", "Input and output both swing"];
}

// Input angles where the links can reach each other.
function inputLimits() {
  const { a, b, c, d } = P;
  const angle = (reach) => (a * a + d * d - reach * reach) / (2 * a * d);
  const far = angle(b + c), near = angle(Math.abs(b - c));
  if (far > 1 || near < -1) return "None";
  const hi = far > -1 ? Math.acos(far) * DEG : null, lo = near < 1 ? Math.acos(near) * DEG : null;
  if (hi === null && lo === null) return "All the way";
  if (hi === null) return `${lo.toFixed(0)}\u00b0 to ${(360 - lo).toFixed(0)}\u00b0`;
  if (lo === null) return `\u2212${hi.toFixed(0)}\u00b0 to ${hi.toFixed(0)}\u00b0`;
  return `\u00b1${lo.toFixed(0)}\u00b0 to \u00b1${hi.toFixed(0)}\u00b0`;
}

// ---------------------------------------------------------------- drawing
let view = null; // how the last drawing was scaled, for dragging
const current = () => samples[Math.round(at * (samples.length - 1))];

function drawLinkage() {
  const surface = setup($("view-linkage"));
  if (!surface) return;
  const { ctx, w, h } = surface, now = current();
  if (!now) {
    ctx.fillStyle = css("--muted");
    ctx.font = `600 17px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("These links do not reach each other here.", w / 2, h / 2);
    view = null;
    return;
  }
  const points = samples.flatMap((s) => [s.A, s.B, s.C]).concat([[0, 0], [P.d, 0]]);
  const xs = points.map((q) => q[0]), ys = points.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = 46;
  const scale = Math.min((w - 2 * pad) / Math.max(1, x1 - x0), (h - 2 * pad) / Math.max(1, y1 - y0));
  const X = (x) => w / 2 + (x - (x0 + x1) / 2) * scale, Y = (y) => h / 2 - (y - (y0 + y1) / 2) * scale;
  view = { X, Y, scale };
  const bar = (from, to, color, width = 13) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(X(from[0]), Y(from[1])); ctx.lineTo(X(to[0]), Y(to[1])); ctx.stroke();
  };
  const O2 = [0, 0], O4 = [P.d, 0], ink = css("--ink");

  // hatched ground under the fixed pins
  ctx.lineCap = "butt";
  for (const pin of [O2, O4]) {
    ctx.strokeStyle = ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(X(pin[0]) - 18, Y(0) + 22); ctx.lineTo(X(pin[0]) + 18, Y(0) + 22); ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let i = -18; i < 18; i += 7) { ctx.beginPath(); ctx.moveTo(X(pin[0]) + i + 7, Y(0) + 22); ctx.lineTo(X(pin[0]) + i, Y(0) + 30); ctx.stroke(); }
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.moveTo(X(pin[0]), Y(0)); ctx.lineTo(X(pin[0]) - 13, Y(0) + 22); ctx.lineTo(X(pin[0]) + 13, Y(0) + 22); ctx.fill();
  }

  ctx.strokeStyle = css("--bad"); ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
  ctx.beginPath();
  samples.forEach(({ C }, i) => (i ? ctx.lineTo(X(C[0]), Y(C[1])) : ctx.moveTo(X(C[0]), Y(C[1]))));
  ctx.stroke();
  ctx.setLineDash([]);

  bar(O2, O4, ink, 5);
  const mid = css("--link-mid");
  if (Math.abs(P.s) > 0.01) {
    ctx.fillStyle = mid; ctx.globalAlpha = 0.28;
    ctx.beginPath(); [now.A, now.B, now.C].forEach((q) => ctx.lineTo(X(q[0]), Y(q[1]))); ctx.fill();
    ctx.globalAlpha = 1;
  } else if (P.p < 0 || P.p > P.b) bar(now.A, now.C, mid);
  bar(now.A, now.B, mid);
  bar(O2, now.A, css("--link-in"));
  bar(O4, now.B, css("--link-out"));
  for (const pin of [O2, O4, now.A, now.B]) {
    ctx.fillStyle = "#fff"; ctx.strokeStyle = ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(X(pin[0]), Y(pin[1]), 4.5, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = css("--bad");
  ctx.beginPath(); ctx.arc(X(now.C[0]), Y(now.C[1]), 5.5, 0, 7); ctx.fill();

  ctx.fillStyle = ink; ctx.font = `600 15px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillText(`Input ${now.input.toFixed(1)}\u00b0`, 16, 14);
  ctx.fillText(`Output ${now.output.toFixed(1)}\u00b0`, 16, 35);
}

const bars = () => [["Input", P.a, "--link-in"], ["Coupler", P.b, "--link-mid"], ["Output", P.c, "--link-out"], ...(groundBox.checked ? [["Fixed", P.d, "--ink"]] : [])];

function drawBars() {
  const surface = setup($("view-bars"));
  if (!surface) return;
  const { ctx, w, h } = surface, list = bars(), left = 150, r = P.width / 2;
  const longest = Math.max(...list.map((b) => b[1])) + P.width;
  const gap = h / list.length, scale = Math.min((w - left - 30) / longest, (gap - 22) / P.width);
  ctx.font = `600 15px ${FONT}`; ctx.textBaseline = "middle"; ctx.lineWidth = 2;
  list.forEach(([name, length, color], i) => {
    const y = gap * (i + 0.5), x0 = left + r * scale, x1 = x0 + length * scale;
    ctx.fillStyle = css("--ink");
    ctx.fillText(name, 18, y - 10);
    ctx.fillStyle = css("--muted");
    ctx.fillText(`${length.toFixed(2)} mm`, 18, y + 11);
    ctx.strokeStyle = css(color);
    ctx.beginPath(); ctx.arc(x0, y, r * scale, Math.PI / 2, -Math.PI / 2); ctx.arc(x1, y, r * scale, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.stroke();
    for (const x of [x0, x1]) { ctx.beginPath(); ctx.arc(x, y, (P.hole / 2) * scale, 0, 7); ctx.stroke(); }
  });
  const thin = P.hole > P.width - 1, short = list.some((b) => b[1] < P.hole + 0.8), warning = $("bar-warning");
  warning.hidden = !thin && !short;
  warning.textContent = thin ? "The hole leaves less than 0.5 mm of material each side. Make the bar wider or the hole smaller."
    : "The two holes in the shortest link nearly touch or overlap. Use smaller pins or a longer link.";
}

function barsDxf() {
  const flat = { segs: [], holes: [], bends: [] }, r = P.width / 2;
  bars().forEach(([, length], i) => {
    const y = i * (P.width + 5), l = [0, y], e = [length, y];
    flat.segs.push(
      { type: "line", a: [0, y - r], b: [length, y - r] }, { type: "arc", c: e, r, a0: -Math.PI / 2, a1: Math.PI / 2 },
      { type: "line", a: [length, y + r], b: [0, y + r] }, { type: "arc", c: l, r, a0: Math.PI / 2, a1: (3 * Math.PI) / 2 }
    );
    flat.holes.push({ c: l, r: P.hole / 2 }, { c: e, r: P.hole / 2 });
  });
  return dxfText(flat);
}

// ---------------------------------------------------------------- results
const torqueOf = (s) => (Math.abs(s.ratio) < 0.1 ? Math.sign(s.ratio || 1) * 10 : 1 / s.ratio);
// A line that jumps from one side of zero to the other is drawn as separate pieces.
function pieces(points, color, jump) {
  const out = [[]];
  points.forEach((q, i) => {
    if (i && Math.abs(q[1] - points[i - 1][1]) > jump) out.push([]);
    out[out.length - 1].push(q);
  });
  return out.filter((pts) => pts.length > 1).map((pts) => ({ pts, color }));
}

function update() {
  samples = sweep();
  const full = samples.length === STEPS + 1, asked = Math.abs(P.to - P.from), warning = $("warning");
  ways = full && Math.abs(asked - 360) < 1e-6 ? 0 : 1; // a full turn repeats; a part turn goes back and forth
  const stat = (value, label, cls = "") => `<div class="tool-stat ${cls}"><b>${value}</b><span>${label}</span></div>`;
  const [type, meaning] = linkageType();
  warning.hidden = full;
  if (samples.length < 2) {
    warning.textContent = `The links do not reach at the start angle. The input can sit at: ${inputLimits()}.`;
    $("stats").innerHTML = stat(type, meaning) + stat(inputLimits(), "Where the input can go", "bad") + stat("None", "Output swing", "bad") + stat("None", "Lowest transmission angle", "bad");
    $("position-table").innerHTML = "";
    samples = [];
    drawLinkage();
    drawBars();
    ["plot-output", "plot-transmission", "plot-speed", "plot-torque"].forEach((id) => setup($(id)));
    return;
  }
  const last = samples[samples.length - 1], outputs = samples.map((s) => s.output);
  const swing = Math.max(...outputs) - Math.min(...outputs), lowest = Math.min(...samples.map((s) => s.m)) * DEG;
  if (!full) warning.textContent = `It jams after ${Math.abs(last.input).toFixed(1)}\u00b0 of the ${asked.toFixed(1)}\u00b0 you asked for: the coupler and output are in line.`;
  $("stats").innerHTML =
    stat(type, meaning) +
    stat(inputLimits(), "Where the input can go", full ? "good" : "bad") +
    stat(`${swing.toFixed(1)}\u00b0`, `Output swing for ${Math.abs(last.input).toFixed(1)}\u00b0 of input`) +
    stat(`${lowest.toFixed(1)}\u00b0`, "Lowest transmission angle", lowest >= 40 ? "good" : lowest >= 20 ? "warn" : "bad");

  const accent = css("--accent"), bad = css("--bad"), xlabel = "input turned (deg)";
  const xs = [samples[0].input, last.input], over = (f) => samples.map((s) => [s.input, f(s)]);
  const zero = { pts: xs.map((x) => [x, 0]), color: css("--muted"), width: 1, dash: [4, 4] };
  plot($("plot-output"), [{ pts: over((s) => s.output), color: css("--link-out") }], { xlabel, ylabel: "output turned (deg)", minSpan: 5 });
  plot($("plot-transmission"), [{ pts: xs.map((x) => [x, 40]), color: bad, width: 1.6, dash: [6, 5] }, { pts: over((s) => s.m * DEG), color: accent }], { xlabel, ylabel: "transmission angle (deg)", minSpan: 5 });
  plot($("plot-speed"), [zero, ...pieces(over((s) => Math.max(-10, Math.min(10, s.ratio))), accent, 5)], { xlabel, ylabel: "output speed / input speed", minSpan: 0.5 });
  plot($("plot-torque"), [zero, ...pieces(over((s) => Math.max(-10, Math.min(10, torqueOf(s)))), accent, 5)], { xlabel, ylabel: "output torque / input torque", minSpan: 0.5 });

  const rows = 12, picked = Array.from({ length: rows + 1 }, (_, i) => samples[Math.round((i / rows) * (samples.length - 1))]);
  $("position-table").innerHTML = "<tr><th>Input angle</th><th>Input turned</th><th>Output turned</th><th>Transmission</th><th>Speed ratio</th><th>Point x</th><th>Point y</th></tr>" +
    picked.map((s) => `<tr><td>${(s.q2 * DEG).toFixed(1)}\u00b0</td><td>${s.input.toFixed(1)}\u00b0</td><td>${s.output.toFixed(1)}\u00b0</td><td>${(s.m * DEG).toFixed(1)}\u00b0</td><td>${Number.isFinite(s.ratio) ? s.ratio.toFixed(2) : "-"}</td><td>${s.C[0].toFixed(2)}</td><td>${s.C[1].toFixed(2)}</td></tr>`).join("");
  drawLinkage();
  drawBars();
}

$("download-dxf").addEventListener("click", () => download("four-bar-links.dxf", barsDxf(), "application/dxf"));
$("download-csv").addEventListener("click", () => {
  const lines = ["InputAngle,InputTurned,OutputTurned,Transmission,SpeedRatio,PointX,PointY"];
  samples.forEach((s) => lines.push([s.q2 * DEG, s.input, s.output, s.m * DEG, Number.isFinite(s.ratio) ? s.ratio : NaN, ...s.C].map((v) => (Number.isFinite(v) ? v.toFixed(4) : "")).join(",")));
  download("four-bar-positions.csv", lines.join("\r\n") + "\r\n", "text/csv");
});

// ---------------------------------------------------------------- movement
const slider = $("position"), playButton = $("play");
let playing = false, heading = 1, lastTime = 0;
function show(value) {
  at = Math.max(0, Math.min(1, value));
  slider.value = at;
  drawLinkage();
}
function frame(time) {
  if (!playing) return;
  const step = Math.min(50, time - lastTime) / (ways ? 2600 : 3600);
  lastTime = time;
  if (samples.length && !$("view-linkage").closest("[hidden]")) {
    let next = at + step * heading;
    if (ways && (next > 1 || next < 0)) heading = next > 1 ? -1 : 1;
    if (!ways) { heading = 1; next %= 1; }
    show(next);
  }
  requestAnimationFrame(frame);
}
function play(on) {
  if (on === playing) return;
  playing = on;
  playButton.textContent = on ? "Pause" : "Play";
  lastTime = performance.now();
  if (on) requestAnimationFrame(frame);
}
playButton.addEventListener("click", () => play(!playing));
slider.addEventListener("input", () => { play(false); show(+slider.value); });

{
  const canvas = $("view-linkage");
  let dragging = false;
  // Turn the input so that it points at the cursor.
  const follow = (event) => {
    if (!view || !samples.length) return;
    const box = canvas.getBoundingClientRect();
    const angle = Math.atan2(view.Y(0) - (event.clientY - box.top), event.clientX - box.left - view.X(0));
    const away = (s) => Math.abs(Math.atan2(Math.sin(s.q2 - angle), Math.cos(s.q2 - angle)));
    let best = 0;
    samples.forEach((s, i) => { if (away(s) < away(samples[best])) best = i; });
    show(best / (samples.length - 1));
  };
  canvas.addEventListener("pointerdown", (event) => { dragging = true; play(false); canvas.setPointerCapture(event.pointerId); follow(event); });
  canvas.addEventListener("pointermove", (event) => { if (dragging) follow(event); });
  const end = () => { dragging = false; };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
}

// Beside the results on a wide screen; folded away above them on a small one.
const inputs = $("calc-inputs");
const wide = window.matchMedia("(min-width: 1001px)");
const placeInputs = () => { inputs.open = wide.matches; };
wide.addEventListener("change", placeInputs);
placeInputs();

usePreset(0);
// Plots in a hidden tab have no width, so draw again whenever a tab opens.
initTabs($("tabs"), [...document.querySelectorAll(".calc-panel")], update, { keepScroll: true });
window.addEventListener("resize", update);
if (document.fonts?.ready) document.fonts.ready.then(update);
play(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
playButton.textContent = playing ? "Pause" : "Play";

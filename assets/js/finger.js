// Finger linkage calculator: the whole finger moves together and every link can be tuned.

import { $, FONT, buildFields, css, download, dxfText, plot, setup } from "./calc-tools.js?v=202612241912";
import { FINGERS, atStraight, straight, sweep } from "./finger-model.js?v=202612241912";
import { initTabs } from "./site.js?v=202612241912";

// ---------------------------------------------------------------- inputs
const mm = (id, label, min, max) => ({ id, label, min, max, step: 0.05, value: FINGERS.index.dims[id] });
const deg = (id, label, min, max) => ({ id, label, min, max, step: 0.1, value: FINGERS.index.dims[id] });
const GROUPS = [
  { id: "bones", name: "Bones", color: "#c9ced8", note: "Pin to pin, in mm.",
    fields: [mm("l1", "First bone, K to P", 15, 80), mm("l2", "Middle bone, P to Q", 10, 60), mm("l3", "Fingertip, Q to tip", 8, 50)] },
  { id: "pip", name: "LinkPIP", color: "#7f9fe6", note: "From pin A on the knuckle mount to pin B on the middle bone.",
    fields: [mm("pip", "Link length, A to B", 10, 90), mm("pb", "Crank, P to B", 2, 20), mm("back", "Pin A behind the knuckle", -10, 15), mm("below", "Pin A below the knuckle", 0, 20), deg("bAngle", "Crank angle (deg)", 90, 220)] },
  { id: "dip", name: "LinkDIP", color: "#d98a1f", note: "From pin C on the first bone to pin D on the fingertip.",
    fields: [mm("dip", "Link length, C to D", 5, 70), mm("pc", "Pin C from the middle joint", 2, 20), mm("qd", "Crank, Q to D", 2, 20), deg("cAngle", "Pin C angle (deg)", 40, 170), deg("dAngle", "Crank angle (deg)", 80, 220)] },
  { id: "actuator", name: "Actuator", color: "#7d889d", note: "It pushes lever pin R and turns the first bone.",
    fields: [mm("lever", "Lever, K to R", 5, 40), mm("stroke", "Stroke", 2, 60), mm("closed", "Length when closed", 40, 140), mm("pivot", "Rear pivot behind the knuckle", 40, 160), deg("stop", "Knuckle stop (deg)", 10, 130)] }
];
const P = {}, extra = {}, setters = {};
const hand = Object.fromEntries(Object.entries(FINGERS).map(([id, f]) => [id, { ...f, id, now: { ...f.dims }, zero: straight(f), design: null, result: null }]));
let chosen = hand.index, ready = false;

const tuned = () => { if (ready) { Object.assign(chosen.now, P); update(); } };
for (const g of GROUPS) {
  const box = document.createElement("details");
  box.className = "group";
  box.id = `group-${g.id}`;
  box.style.setProperty("--swatch", g.color);
  box.innerHTML = `<summary>${g.name}</summary><p>${g.note}</p><div></div>`;
  $("groups").append(box);
  Object.assign(setters, buildFields(box.lastElementChild, g.fields, P, tuned));
}
buildFields($("force-inputs"), [{ id: "push", label: "Actuator push (N)", min: 1, max: 300, step: 1, value: 60 }], extra, () => update());
buildFields($("bar-inputs"), [
  { id: "width", label: "Bar width", min: 2, max: 30, step: 0.1, value: 6.5 },
  { id: "hole", label: "Pin hole diameter", min: 0.5, max: 10, step: 0.1, value: 1.5 }
], extra, () => update());
$("every-finger").addEventListener("change", () => update());

const openGroup = (id) => {
  $("calc-inputs").open = true;
  GROUPS.forEach((g) => { $(`group-${g.id}`).open = g.id === id; });
  $(`group-${id}`).scrollIntoView({ block: "nearest" });
};
const isChanged = (f) => Object.keys(f.dims).some((k) => Math.abs(f.now[k] - f.dims[k]) > 1e-9);
const fill = () => Object.keys(setters).forEach((k) => setters[k](chosen.now[k]));

for (const f of Object.values(hand)) {
  const button = document.createElement("button");
  button.type = "button";
  button.innerHTML = `<canvas height="104" aria-hidden="true"></canvas><div><b>${f.name}</b><span></span></div>`;
  button.addEventListener("click", () => { chosen = f; fill(); update(); });
  $("fingers").append(button);
  f.button = button;
  f.design = sweep(f.dims, f.zero);
  f.result = f.design;
}
$("reset").addEventListener("click", () => { chosen.now = { ...chosen.dims }; fill(); update(); });

// ---------------------------------------------------------------- drawing
let at = 0, view = null;
const sampleAt = (result, t) => result.list[Math.round(t * (result.list.length - 1))];

// Scale from everything the finger passes through, so it stays put while it moves.
function fit(f, w, h, left, pad, limit = Infinity) {
  const x = [left], y = [];
  for (const { list } of [f.result, f.design]) for (let i = 0; i < list.length; i += 8) {
    const s = list[i];
    for (const q of [s.tip, s.Q, s.D, s.P, s.R, s.A]) { x.push(q[0]); y.push(q[1]); }
  }
  const x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y);
  const k = Math.min(limit, (w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0));
  return { k, X: (v) => w / 2 + (v - (x0 + x1) / 2) * k, Y: (v) => h / 2 - (v - (y0 + y1) / 2) * k };
}

// A rounded body around some pins: r is its radius in mm.
function body(ctx, v, pins, r, color, edge = "#4a5160") {
  const trace = () => { ctx.beginPath(); pins.forEach((q, i) => (i ? ctx.lineTo(v.X(q[0]), v.Y(q[1])) : ctx.moveTo(v.X(q[0]), v.Y(q[1])))); ctx.closePath(); };
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.strokeStyle = edge; ctx.lineWidth = 2 * r * v.k + 2.6; trace(); ctx.stroke();
  ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = 2 * r * v.k; trace(); ctx.stroke(); ctx.fill();
}
const between = (p, q, mmFromP) => { const n = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * mmFromP) / n, p[1] + ((q[1] - p[1]) * mmFromP) / n]; };

function drawFinger(ctx, v, s, f, small) {
  const edge = "#4a5160", tipR = 5.5, end = between(s.tip, s.Q, Math.min(tipR, f.l3 * 0.6));
  // knuckle mount
  body(ctx, v, [s.K, s.A, [s.A[0] - 2, s.A[1] - 3], [Math.min(s.A[0], 0) - 8, s.A[1] - 3], [-8, 0]], 1.5, "#aab1be");
  // actuator: housing, then rod
  const flat = (p, q, width, color) => {
    ctx.lineCap = "butt";
    ctx.strokeStyle = edge; ctx.lineWidth = width * v.k + 2.6;
    ctx.beginPath(); ctx.moveTo(v.X(p[0]), v.Y(p[1])); ctx.lineTo(v.X(q[0]), v.Y(q[1])); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = width * v.k; ctx.stroke();
  };
  flat(s.T, s.R, 4, "#dfe3ea");
  flat(s.T, between(s.T, s.R, Math.max(10, f.closed - 14)), 12, "#7d889d");
  body(ctx, v, [s.K, s.R, s.P, s.C], 5, "#e4e7ed");
  body(ctx, v, [s.P, s.B, s.Q], 4.6, "#f3f4f7");
  body(ctx, v, [s.Q, s.D, end], tipR, "#d3d8e1");
  body(ctx, v, [s.A, s.B], 3.3, css("--link-pip"));
  body(ctx, v, [s.C, s.D], 3.1, css("--link-dip"));
  if (small) return;
  for (const [name, pin, dx, dy] of [["K", s.K, 0, -1], ["P", s.P, 0, -1], ["Q", s.Q, 0, -1], ["A", s.A, 0, 1], ["B", s.B, -1, -1], ["C", s.C, 0, 1], ["D", s.D, 0, -1], ["R", s.R, 0, -1]]) {
    const x = v.X(pin[0]), y = v.Y(pin[1]);
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#12151c"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(x, y, Math.max(2.4, 1.1 * v.k), 0, 7); ctx.fill(); ctx.stroke();
    if (v.k < 2.4) continue;
    ctx.font = `700 14px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 4; ctx.strokeStyle = "#fff"; ctx.fillStyle = "#12151c";
    const lx = x + dx * 13, ly = y + dy * 15;
    ctx.strokeText(name, lx, ly); ctx.fillText(name, lx, ly);
  }
}

function draw() {
  const small = $("fingers").querySelector("canvas"), room = [small.clientWidth, +(small.dataset.h || small.getAttribute("height")), -8, 9];
  const same = Math.min(...Object.values(hand).filter((f) => f.result.list.length).map((f) => fit(f, ...room).k)); // one scale for all four
  for (const f of Object.values(hand)) {
    const surface = setup(f.button.querySelector("canvas")), s = f.result.list.length ? sampleAt(f.result, at) : null;
    if (surface && s) {
      surface.ctx.save();
      drawFinger(surface.ctx, fit(f, ...room, same), s, f.now, true);
      surface.ctx.restore();
    }
  }
  const surface = setup($("view-finger"));
  if (!surface) return;
  const { ctx, w, h } = surface, f = chosen;
  view = { ...fit(f, w, h, w < 620 ? -28 : -f.now.pivot, 34), pose: null };
  if (isChanged(f)) {
    // the CAD finger at the same actuator travel, for comparison
    const used = f.result.list.length ? sampleAt(f.result, at).used : at * f.design.travel;
    const g = sampleAt(f.design, Math.min(1, used / f.design.travel));
    ctx.strokeStyle = css("--muted"); ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); [g.K, g.P, g.Q, g.tip].forEach((q, i) => (i ? ctx.lineTo(view.X(q[0]), view.Y(q[1])) : ctx.moveTo(view.X(q[0]), view.Y(q[1])))); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (!f.result.list.length) {
    ctx.fillStyle = css("--ink"); ctx.font = `600 17px ${FONT}`; ctx.textAlign = "center";
    ctx.fillText("The finger does not fit together like this.", w / 2, 40);
    return;
  }
  const s = sampleAt(f.result, at);
  ctx.strokeStyle = css("--bad"); ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
  ctx.beginPath(); f.result.list.forEach(({ tip }, i) => (i ? ctx.lineTo(view.X(tip[0]), view.Y(tip[1])) : ctx.moveTo(view.X(tip[0]), view.Y(tip[1])))); ctx.stroke();
  ctx.setLineDash([]);
  drawFinger(ctx, view, s, f.now, false);
  view.pose = s;
  ctx.fillStyle = css("--ink"); ctx.font = `600 15px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  [`Actuator out ${s.used.toFixed(1)} mm`, `Knuckle ${s.mcp.toFixed(0)}\u00b0`, `Middle joint ${s.pip.toFixed(0)}\u00b0`, `End joint ${s.dip.toFixed(0)}\u00b0`]
    .forEach((line, i) => ctx.fillText(line, 16, h - 78 + i * 21));
}

// ---------------------------------------------------------------- links to cut
const linksToCut = () => ($("every-finger").checked ? Object.values(hand) : [chosen])
  .flatMap((f) => [[`${f.name} LinkPIP`, f.now.pip, "--link-pip"], [`${f.name} LinkDIP`, f.now.dip, "--link-dip"]]);

function drawBars() {
  const surface = setup($("view-bars"));
  if (!surface) return;
  const { ctx, w, h } = surface, list = linksToCut(), left = 150, r = extra.width / 2;
  const columns = list.length > 2 ? 2 : 1, rows = list.length / columns, cell = w / columns, gap = h / rows;
  const scale = Math.min((cell - left - 24) / (Math.max(...list.map((b) => b[1])) + extra.width), (gap - 16) / extra.width);
  ctx.textBaseline = "middle"; ctx.lineWidth = 2;
  list.forEach(([name, length, color], i) => {
    const y = gap * (Math.floor(i / columns) + 0.5), x = cell * (i % columns), x0 = x + left + r * scale, x1 = x0 + length * scale;
    ctx.font = `600 14px ${FONT}`; ctx.fillStyle = css("--ink"); ctx.fillText(name, x + 16, y - 9);
    ctx.fillStyle = css("--muted"); ctx.fillText(`${length.toFixed(2)} mm`, x + 16, y + 10);
    ctx.strokeStyle = css(color);
    ctx.beginPath(); ctx.arc(x0, y, r * scale, Math.PI / 2, -Math.PI / 2); ctx.arc(x1, y, r * scale, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.stroke();
    for (const c of [x0, x1]) { ctx.beginPath(); ctx.arc(c, y, (extra.hole / 2) * scale, 0, 7); ctx.stroke(); }
  });
  $("bar-warning").hidden = extra.hole <= extra.width - 1;
  $("bar-warning").textContent = "The hole leaves less than 0.5 mm of material each side. Make the bar wider or the hole smaller.";
}
function barsDxf() {
  const flat = { segs: [], holes: [], bends: [] }, r = extra.width / 2;
  linksToCut().forEach(([, length], i) => {
    const y = i * (extra.width + 5), a = [0, y], b = [length, y];
    flat.segs.push(
      { type: "line", a: [0, y - r], b: [length, y - r] }, { type: "arc", c: b, r, a0: -Math.PI / 2, a1: Math.PI / 2 },
      { type: "line", a: [length, y + r], b: [0, y + r] }, { type: "arc", c: a, r, a0: Math.PI / 2, a1: (3 * Math.PI) / 2 }
    );
    flat.holes.push({ c: a, r: extra.hole / 2 }, { c: b, r: extra.hole / 2 });
  });
  return dxfText(flat);
}

// ---------------------------------------------------------------- results
const clip = (v, low, high) => Math.max(low, Math.min(high, v));
const lowest = (list, key) => Math.min(...list.map((s) => s[key]));
const grade = (angle) => (angle >= 40 ? "good" : angle >= 20 ? "warn" : "bad");
const WHY = {
  actuator: "the actuator cannot reach the lever",
  stop: "the closed actuator already holds the knuckle past its stop",
  LinkPIP: "LinkPIP cannot reach its crank",
  LinkDIP: "LinkDIP cannot reach its crank"
};

function update() {
  for (const f of Object.values(hand)) {
    f.result = sweep(f.now, f.zero);
    const { list, fail } = f.result;
    f.button.setAttribute("aria-pressed", f === chosen);
    f.button.querySelector("span").textContent = !list.length ? "Does not fit" : `${list.at(-1).total.toFixed(0)}\u00b0 curl${fail || f.result.early ? ", jams" : ""}${isChanged(f) ? ", tuned" : ""}`;
  }
  const f = chosen, { list, fail, early } = f.result, warning = $("warning");
  $("tuning").textContent = `${f.name} finger`;
  $("reset").disabled = !isChanged(f);
  $("ghost-key").hidden = !isChanged(f);
  warning.hidden = !fail && !early;
  warning.textContent = !list.length ? `It does not go together: ${WHY[fail]}.` : [
    early && `It cannot open fully: below ${list[0].used.toFixed(1)} mm of travel, ${WHY[early]}.`,
    fail && `It cannot close fully: above ${list.at(-1).used.toFixed(1)} mm of travel, ${WHY[fail]}.`
  ].filter(Boolean).join(" ");

  const stat = (value, label, cls = "") => `<div class="tool-stat ${cls}"><b>${value}</b><span>${label}</span></div>`;
  const plots = ["plot-joints", "plot-transmission", "plot-loads", "plot-tip"];
  if (list.length < 2) {
    $("stats").innerHTML = stat("None", "Total curl", "bad") + stat("None", "Knuckle, middle and end joint", "bad") + stat("None", "Lowest transmission angle", "bad") + stat("None", "Load in LinkPIP", "bad");
    plots.forEach((id) => setup($(id)));
  } else {
    const last = list.at(-1), before = f.design.list.at(-1), pip = lowest(list, "tPip"), dip = lowest(list, "tDip"), low = Math.min(pip, dip);
    const held = atStraight(f.now, f.flat), change = last.total - before.total;
    $("stats").innerHTML =
      stat(`${last.total.toFixed(0)}\u00b0`, isChanged(f) ? `Total curl, ${Math.abs(change) < 0.5 ? "the same as" : `${Math.abs(change).toFixed(0)}\u00b0 ${change > 0 ? "more" : "less"} than`} the CAD` : "Total curl, as designed", fail || early ? "bad" : "") +
      stat(`${last.mcp.toFixed(0)}\u00b0, ${last.pip.toFixed(0)}\u00b0, ${last.dip.toFixed(0)}\u00b0`, `Knuckle, middle and end joint, using ${last.used.toFixed(1)} of ${f.now.stroke.toFixed(1)} mm`) +
      stat(`${low.toFixed(0)}\u00b0`, `Lowest transmission angle, in ${pip < dip ? "LinkPIP" : "LinkDIP"}`, grade(low)) +
      stat(held ? `${held.pip.toFixed(1)} N` : "None", "In LinkPIP for each newton on a straight fingertip");

    const xlabel = "actuator travel (mm)", over = (value) => list.map((s) => [s.used, value(s)]), ends = [list[0].used, last.used];
    const level = (y, color) => ({ pts: ends.map((x) => [x, y]), color, width: 1.4, dash: [6, 5] });
    const pipColor = css("--link-pip"), dipColor = css("--link-dip");
    plot($("plot-joints"), [level(0, css("--muted")), { pts: over((s) => s.mcp), color: css("--ink") }, { pts: over((s) => s.pip), color: pipColor }, { pts: over((s) => s.dip), color: dipColor }], { xlabel, ylabel: "bend (deg)", minSpan: 5 });
    plot($("plot-transmission"), [level(40, css("--bad")), { pts: over((s) => s.tPip), color: pipColor }, { pts: over((s) => s.tDip), color: dipColor }], { xlabel, ylabel: "transmission angle (deg)", minSpan: 5 });
    plot($("plot-loads"), [level(0, css("--muted")), { pts: over((s) => clip(s.load.pip, -40, 40)), color: pipColor }, { pts: over((s) => clip(s.load.dip, -40, 40)), color: dipColor }], { xlabel, ylabel: "link load per tip newton", minSpan: 1 });
    plot($("plot-tip"), [{ pts: over((s) => clip(extra.push / Math.abs(s.load.actuator), 0, 50)), color: css("--accent") }], { xlabel, ylabel: "fingertip load (N)", minSpan: 1 });
  }

  $("finger-table").innerHTML = "<tr><th>Finger</th><th>Total curl</th><th>Knuckle</th><th>Middle</th><th>End</th><th>Travel</th><th>Lowest transmission</th><th>LinkPIP load</th><th>LinkDIP load</th></tr>" +
    Object.values(hand).map((g) => {
      const r = g.result.list, e = r.at(-1), held = atStraight(g.now, g.flat);
      const cells = r.length ? [`${e.total.toFixed(0)}\u00b0`, `${e.mcp.toFixed(0)}\u00b0`, `${e.pip.toFixed(0)}\u00b0`, `${e.dip.toFixed(0)}\u00b0`, `${e.used.toFixed(1)} mm`, `${Math.min(lowest(r, "tPip"), lowest(r, "tDip")).toFixed(0)}\u00b0`, held ? `${held.pip.toFixed(1)} N/N` : "-", held ? `${held.dip.toFixed(1)} N/N` : "-"] : Array(8).fill("-");
      return `<tr class="${g === f ? "is-current" : ""}"><td>${g.name}${isChanged(g) ? ", tuned" : ""}</td>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
    }).join("");
  draw();
  drawBars();
}

$("download-dxf").addEventListener("click", () => download($("every-finger").checked ? "hand-links.dxf" : `${chosen.id}-links.dxf`, barsDxf(), "application/dxf"));
$("download-csv").addEventListener("click", () => {
  const rows = chosen.result.list.map((s) => [s.used, s.mcp, s.pip, s.dip, s.total, s.tPip, s.tDip, s.load.pip, s.load.dip, s.load.actuator, ...s.tip].map((v) => v.toFixed(4)).join(","));
  download(`${chosen.id}-positions.csv`, ["ActuatorTravel,Knuckle,MiddleJoint,EndJoint,TotalCurl,TransmissionPIP,TransmissionDIP,LinkPIPLoad,LinkDIPLoad,ActuatorLoad,TipX,TipY", ...rows].join("\r\n") + "\r\n", "text/csv");
});

// ---------------------------------------------------------------- movement
const slider = $("position"), playButton = $("play");
let playing = false, heading = 1, lastTime = 0;
function show(value) {
  at = clip(value, 0, 1);
  slider.value = at;
  draw();
}
function frame(time) {
  if (!playing) return;
  const next = at + (Math.min(50, time - lastTime) / 2800) * heading;
  lastTime = time;
  if (next > 1 || next < 0) heading = next > 1 ? -1 : 1;
  show(next);
  requestAnimationFrame(frame);
}
function play(on) {
  if (on !== playing) {
    playing = on;
    lastTime = performance.now();
    if (on) requestAnimationFrame(frame);
  }
  playButton.textContent = playing ? "Pause" : "Play";
}
playButton.addEventListener("click", () => play(!playing));
slider.addEventListener("input", () => { play(false); show(+slider.value); });

// A click picks the part under the cursor; a sideways drag moves the actuator.
{
  const canvas = $("view-finger");
  const partAt = (event) => {
    const s = view?.pose;
    if (!s) return null;
    const box = canvas.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
    const away = (p, q) => {
      const ax = view.X(p[0]), ay = view.Y(p[1]), dx = view.X(q[0]) - ax, dy = view.Y(q[1]) - ay;
      const t = clip(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      return Math.hypot(x - ax - t * dx, y - ay - t * dy) / view.k;
    };
    if (away(s.A, s.B) < 4.5) return "pip";
    if (away(s.C, s.D) < 4.5) return "dip";
    if (Math.min(away(s.K, s.P), away(s.P, s.Q), away(s.Q, s.tip)) < 8) return "bones";
    return away(s.T, s.R) < 9 ? "actuator" : null;
  };
  let start = null;
  canvas.addEventListener("pointerdown", (event) => { start = { x: event.clientX, at, moved: false, part: partAt(event) }; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener("pointermove", (event) => {
    if (!start) { canvas.style.cursor = partAt(event) ? "pointer" : ""; return; }
    const dx = event.clientX - start.x;
    if (Math.abs(dx) > 5) start.moved = true;
    if (start.moved) { play(false); show(start.at + dx / (canvas.clientWidth * 0.6)); }
  });
  canvas.addEventListener("pointerup", () => { if (start && !start.moved && start.part) openGroup(start.part); start = null; });
  canvas.addEventListener("pointercancel", () => { start = null; });
}

// Beside the results on a wide screen; folded away above them on a small one.
const wide = window.matchMedia("(min-width: 1001px)");
const placeInputs = () => { $("calc-inputs").open = wide.matches; };
wide.addEventListener("change", placeInputs);
placeInputs();

ready = true;
$("group-pip").open = true;
fill();
update();
initTabs($("tabs"), [...document.querySelectorAll(".calc-panel")], update, { keepScroll: true });
window.addEventListener("resize", update);
if (document.fonts?.ready) document.fonts.ready.then(update);
play(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);

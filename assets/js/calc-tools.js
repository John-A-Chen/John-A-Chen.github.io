// Shared by the calculators: input fields, plots, and DXF and CSV downloads.

export const $ = (id) => document.getElementById(id);
export const css = (name) => getComputedStyle($("main-content")).getPropertyValue(name).trim();
export const DEG = 180 / Math.PI;
export const FONT = 'Archivo, "Segoe UI", sans-serif';

// A slider and a number box for each field. values holds the current numbers;
// the returned setters change one without a redraw.
export function buildFields(host, list, values, onChange) {
  const setters = {};
  for (const f of list) {
    values[f.id] = f.value;
    const row = document.createElement("div");
    row.className = "field";
    row.innerHTML = `<label for="f-${f.id}">${f.label}</label>
      <input type="range" min="${f.min}" max="${f.max}" step="${f.step}" value="${f.value}" aria-label="${f.label}">
      <input type="number" id="f-${f.id}" min="${f.min}" max="${f.max}" step="${f.step}" value="${f.value}">`;
    host.appendChild(row);
    const [range, number] = row.querySelectorAll("input");
    const set = (raw, from) => {
      const x = parseFloat(raw);
      if (!Number.isFinite(x)) {
        number.value = values[f.id];
        return;
      }
      values[f.id] = Math.min(f.max, Math.max(f.min, x));
      if (from !== range) range.value = values[f.id];
      number.value = values[f.id];
      onChange();
    };
    range.addEventListener("input", () => set(range.value, range));
    number.addEventListener("change", () => set(number.value, number));
    setters[f.id] = (v) => {
      values[f.id] = v;
      range.value = v;
      number.value = v;
    };
  }
  return setters;
}

export function dxfText(flat) {
  const f = (v) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(4);
  const out = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "4", "0", "ENDSEC",
    "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", "2",
    "0", "LAYER", "2", "CUT", "70", "0", "62", "7", "6", "CONTINUOUS",
    "0", "LAYER", "2", "BEND", "70", "0", "62", "1", "6", "CONTINUOUS",
    "0", "ENDTAB", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES"];
  const line = (g, layer) => out.push("0", "LINE", "8", layer, "10", f(g.a[0]), "20", f(g.a[1]), "30", "0", "11", f(g.b[0]), "21", f(g.b[1]), "31", "0");
  for (const g of flat.segs) {
    if (g.type === "line") line(g, "CUT");
    else {
      const norm = (v) => (((v * DEG) % 360) + 360) % 360;
      out.push("0", "ARC", "8", "CUT", "10", f(g.c[0]), "20", f(g.c[1]), "30", "0", "40", f(g.r), "50", f(norm(g.a0)), "51", f(norm(g.a1)));
    }
  }
  for (const h of flat.holes) out.push("0", "CIRCLE", "8", "CUT", "10", f(h.c[0]), "20", f(h.c[1]), "30", "0", "40", f(h.r));
  for (const b of flat.bends) line(b, "BEND");
  out.push("0", "ENDSEC", "0", "EOF");
  return out.join("\r\n") + "\r\n";
}

export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function setup(canvas) {
  if (!canvas.dataset.h) canvas.dataset.h = canvas.getAttribute("height"); // setting canvas.height rewrites the attribute
  const w = canvas.clientWidth, h = +canvas.dataset.h;
  if (!w) return null; // inside a hidden tab
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

export function niceStep(span, target) {
  const raw = span / target, mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * mag;
}

export function plot(canvas, series, opt) {
  const view = setup(canvas);
  if (!view) return;
  const { ctx, w, h } = view;
  const pad = { l: 60, r: 14, t: 12, b: 40 };
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const s of series) for (const [x, y] of s.pts) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const span = Math.max(y1 - y0, opt.minSpan || 1e-6);
  y0 -= span * 0.12;
  y1 = y0 + span * 1.24;
  const X = (x) => pad.l + ((x - x0) / (x1 - x0)) * (w - pad.l - pad.r);
  const Y = (y) => h - pad.b - ((y - y0) / (y1 - y0)) * (h - pad.t - pad.b);
  const grid = "rgba(18, 21, 28, 0.13)", muted = css("--muted");
  ctx.font = `500 13px ${FONT}`;
  ctx.lineWidth = 1;
  const xs = niceStep(x1 - x0, 7), ys = niceStep(y1 - y0, 5);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let x = Math.ceil(x0 / xs) * xs; x <= x1 + 1e-9; x += xs) {
    ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(X(x), pad.t); ctx.lineTo(X(x), h - pad.b); ctx.stroke();
    ctx.fillStyle = muted; ctx.fillText(String(+x.toFixed(6)), X(x), h - pad.b + 6);
  }
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  const dec = Math.max(0, -Math.floor(Math.log10(ys)));
  for (let y = Math.ceil(y0 / ys) * ys; y <= y1 + 1e-9; y += ys) {
    ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(pad.l, Y(y)); ctx.lineTo(w - pad.r, Y(y)); ctx.stroke();
    ctx.fillStyle = muted; ctx.fillText(y.toFixed(dec), pad.l - 7, Y(y));
  }
  ctx.fillStyle = muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillText(opt.xlabel, (pad.l + w - pad.r) / 2, h - 3);
  ctx.save();
  ctx.translate(13, (pad.t + h - pad.b) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = "top";
  ctx.fillText(opt.ylabel, 0, 0);
  ctx.restore();
  for (const s of series) {
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.width || 2.2;
    ctx.globalAlpha = s.alpha || 1;
    ctx.setLineDash(s.dash || []);
    ctx.beginPath();
    s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
}

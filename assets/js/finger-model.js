// The robot hand's finger as one mechanism: an actuator, three bones and two crossed four-bars.
// Millimetres and radians. The knuckle K is the origin, x points along the straight finger and
// y towards the back of the hand, so the finger curls clockwise.
//
// Dimensions are from the Hand 2 CAD. The crank angles and the rear pivot height were fitted to
// its solved positions, which this model follows to within 0.4 degrees.

const RAD = Math.PI / 180;
const index = {
  l1: 37.6, l2: 22.1, l3: 20.3,
  pip: 35, pb: 6.4, back: 1.75, below: 7.25, bAngle: 158.7,
  dip: 20, pc: 6.4, qd: 7, cAngle: 106, dAngle: 147,
  lever: 15.44, pivot: 91.3, rise: 1.5, closed: 82.5, stroke: 25, stop: 95
};
// `flat` is the knuckle angle, in degrees, where the CAD draws the finger straight.
export const FINGERS = {
  index: { name: "Index", flat: -2, dims: index },
  middle: { name: "Middle", flat: -2.5, dims: { ...index, l2: 26.1, l3: 25.2, dip: 24, bAngle: 159.5, cAngle: 106.5, dAngle: 149.5, pivot: 92.8, rise: 1.4 } },
  ring: { name: "Ring", flat: -2, dims: { ...index } },
  pinky: { name: "Pinky", flat: 0.3, dims: { ...index, l1: 30.1, l2: 18.2, l3: 20, pip: 27.5, bAngle: 156.9, dip: 16, cAngle: 105.1, dAngle: 159.4, pivot: 86.3, rise: 3, closed: 77.5, stroke: 20 } }
};
const LEVER_ANGLE = 122.87 * RAD; // lever pin R, from the first bone

const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const cross = (p, q) => p[0] * q[1] - p[1] * q[0];
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const unit = (v) => { const n = Math.hypot(...v); return [v[0] / n, v[1] / n]; };

// The far end of a link of length b from pin A, on a crank of length c about O.
function meet(A, b, O, c) {
  const d = sub(O, A), e = Math.hypot(...d);
  if (e < 1e-9 || e > b + c || e < Math.abs(b - c)) return null;
  const k = (b * b - c * c + e * e) / (2 * e), h = Math.sqrt(Math.max(0, b * b - k * k)), u = unit(d);
  return [A[0] + k * u[0] - h * u[1], A[1] + k * u[1] + h * u[0]];
}
function transmission(from, pin, centre) {
  const a = unit(sub(from, pin)), b = unit(sub(centre, pin));
  const m = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1])));
  return Math.min(m, Math.PI - m) / RAD;
}

// Every pin with the knuckle bent by `bend` radians, or { fail } naming the link that cannot reach.
export function pose(f, bend) {
  const K = [0, 0], A = [-f.back, -f.below], T = [-f.pivot, f.rise];
  const P = polar(f.l1, -bend), R = polar(f.lever, LEVER_ANGLE - bend), C = add(P, polar(f.pc, -bend - f.cAngle * RAD));
  const B = meet(A, f.pip, P, f.pb);
  if (!B) return { fail: "LinkPIP" };
  const a2 = Math.atan2(B[1] - P[1], B[0] - P[0]) - f.bAngle * RAD, Q = add(P, polar(f.l2, a2));
  const D = meet(C, f.dip, Q, f.qd);
  if (!D) return { fail: "LinkDIP" };
  const a3 = Math.atan2(D[1] - Q[1], D[0] - Q[0]) - f.dAngle * RAD;
  return { K, A, T, P, R, C, B, Q, D, tip: add(Q, polar(f.l3, a3)), bend, a2, a3, tPip: transmission(A, B, P), tDip: transmission(C, D, Q) };
}

// Knuckle bend for an actuator of this length, pin to pin.
export function bendFor(f, length) {
  const T = [-f.pivot, f.rise], t = Math.hypot(...T);
  const cos = (f.lever ** 2 + t * t - length * length) / (2 * f.lever * t);
  return Math.abs(cos) > 1 ? null : wrap(LEVER_ANGLE - (Math.atan2(T[1], T[0]) - Math.acos(cos)));
}
const lengthFor = (f, bend) => Math.hypot(...sub(polar(f.lever, LEVER_ANGLE - bend), [-f.pivot, f.rise]));

// Forces for 1 N pushing the fingertip back, square to the last bone. Positive links are squeezed.
export function forces(s) {
  const W = polar(1, s.a3 + Math.PI / 2), ab = unit(sub(s.B, s.A)), cd = unit(sub(s.D, s.C)), rod = unit(sub(s.R, s.T));
  const dip = -cross(sub(s.tip, s.Q), W) / cross(sub(s.D, s.Q), cd);
  const pip = -(cross(sub(s.tip, s.P), W) + dip * cross(sub(s.D, s.P), cd)) / cross(sub(s.B, s.P), ab);
  const actuator = -(cross(s.tip, W) + pip * cross(s.B, ab)) / cross(s.R, rod);
  return { pip, dip, actuator };
}

// The finger over the part of the actuator's stroke where it fits together. `early` names what stops it
// from opening fully and `fail` what stops it from closing. Joint angles are measured from `zero`, the CAD's straight pose.
export function sweep(f, zero, steps = 240) {
  const list = [], endLength = Math.min(f.closed + f.stroke, lengthFor(f, f.stop * RAD));
  const travel = endLength - f.closed;
  let fail = travel <= 0 ? "stop" : null, early = null, before = null;
  for (let i = 0; !fail && i <= steps; i++) {
    const used = (travel * i) / steps, bend = bendFor(f, f.closed + used);
    const now = bend === null ? { fail: "actuator" } : pose(f, bend);
    if (now.fail) {
      if (before) { fail = now.fail; break; }
      early = now.fail;
      continue;
    }
    const near = (raw, last) => (last === undefined ? wrap(raw) : last + wrap(raw - last));
    now.rawPip = near(-bend - now.a2 - zero.pip, before?.rawPip);
    now.rawDip = near(now.a2 - now.a3 - zero.dip, before?.rawDip);
    Object.assign(now, { used, mcp: bend / RAD, pip: now.rawPip / RAD, dip: now.rawDip / RAD });
    now.total = now.mcp + now.pip + now.dip;
    now.load = forces(now);
    list.push(now);
    before = now;
  }
  return { list, fail: list.length > 1 ? fail : fail || early, early, travel };
}
export function straight({ dims, flat }) {
  const s = pose(dims, flat * RAD);
  return { pip: -flat * RAD - s.a2, dip: s.a2 - s.a3 };
}
// The straight finger, which is how the paper tests strength.
export function atStraight(f, flat) {
  const s = pose(f, flat * RAD);
  return s.fail ? null : forces(s);
}

/* Helpers for describing a build. Used by builds.js, the fit checker and the design files. */
(function (root) {
  const KIT = typeof module !== 'undefined' ? require('./parts.js') : root.KIT;
  const R = Math.PI / 180, cos = a => Math.cos(a * R), sin = a => Math.sin(a * R);
  const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
  const at = (p, d, a) => [p[0] + d * cos(a), p[1] + d * sin(a)];            /* point at distance d and angle a from p */
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / R;           /* direction from a to b, degrees */
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  /* where a bar of length r1 from a and a bar of length r2 from b meet; side 1 = left of the line a to b, -1 = right */
  function meet(a, r1, b, r2, side) {
    const d = dist(a, b), c = (r1 * r1 + d * d - r2 * r2) / (2 * r1 * d);
    if (Math.abs(c) > 1) throw Error(`bars of ${r1} and ${r2} mm cannot meet, their ends are ${d.toFixed(1)} mm apart`);
    return at(a, r1, ang(a, b) + (side || 1) * Math.acos(c) / R);
  }
  /* angle for gear b (teeth zb, at pb) so that its teeth fit gear a (teeth za, at pa, turned aa), both seen along the same axis */
  function mesh(pa, za, aa, pb, zb) { const th = ang(pa, pb), u = (th - aa) * za / 360; return th + 180 - (.5 - u) * 360 / zb; }
  const AX = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  function rotation(axis, deg) { const v = AX[axis] || axis, l = Math.hypot(...v), s = Math.sin(deg * R / 2) / l; return [v[0] * s, v[1] * s, v[2] * s, Math.cos(deg * R / 2)]; }
  function spinVec(q, v) { const [x, y, z, w] = q, c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], u = [x, y, z], k = c(u, v), m = c(u, k); return v.map((e, i) => e + 2 * (w * k[i] + m[i])); }

  /* P(type, [x,y,z], [direction it arrives from], {o, a, w, bend}) adds a piece; P.out is the list */
  function list() {
    const L = [], S = []; let step = 1;
    const P = (t, p, f, x) => {
      const o = Object.assign({ t, p: p.slice(), o: 'z', a: 0, s: step, f: (f || [0, 60, 0]).slice() }, x);
      if (S.length) { let q = KIT.quat(o); for (let i = S.length - 1; i >= 0; i--) { const T = S[i], d = o.p.map((e, k) => e - T.at[k]); o.p = spinVec(T.q, d).map((e, k) => e + T.at[k] + T.shift[k]); o.f = spinVec(T.q, o.f); q = KIT.mul(T.q, q); } o.q = q; }
      L.push(o); return o;
    };
    P.step = n => { step = n; };
    /* everything added inside fn turns together: about the point c, round an axis, by deg, then moved by shift */
    P.turn = (c, axis, deg, fn, shift) => { S.push({ at: c, q: rotation(axis, deg), shift: shift || [0, 0, 0] }); fn(); S.pop(); };
    /* threaded rod along z at h with a nut on each end; z0 and z1 are the outer faces that the nuts press on */
    P.rod = (type, h, z0, z1, x) => { P(type, [h[0], h[1], (z0 + z1) / 2], [0, 0, 110], x); P('nut', [h[0], h[1], z1], [0, 0, 70]); P('nut', [h[0], h[1], z0], [0, 0, -70], { o: '-z' }); };
    /* bolt along z at h: head on face z0, nut on face z1 (either way round) */
    P.bolt = (type, h, z0, z1) => { const q = z1 > z0; P(type, [h[0], h[1], z0], [0, 0, q ? -60 : 60], { o: q ? 'z' : '-z' }); P('nut', [h[0], h[1], z1], [0, 0, q ? 60 : -60], { o: q ? 'z' : '-z' }); };
    P.out = L; return P;
  }
  /* The best side to look from while the pieces of one step go in: roughly where they arrive from, kept at a three-quarter angle.
     view = the build's own [turn, tilt]; returns [turn, tilt] in degrees. */
  function stepView(view, parts, step, lay) {
    let x = 0, y = 0, z = 0, n = 0;
    for (const p of parts) if (p.s === step) { const f = lay ? [p.f[0], p.f[2], -p.f[1]] : p.f, l = Math.hypot(...f); if (l > 1) { x += f[0] / l; y += f[1] / l; z += f[2] / l; n++; } }
    if (!n) return view.slice();
    const l = Math.hypot(x, y, z) || 1, up = y / l, flat = Math.hypot(x, z) / l; let az = view[0];
    if (flat > .45) { const a = Math.atan2(x, z) / R, d = ((view[0] - a + 540) % 360) - 180; az = a + Math.max(-38, Math.min(38, d)); }
    return [az, Math.max(-24, Math.min(58, view[1] + (up < -.5 ? -30 : 16 * up)))];
  }
  /* The build files place pieces on the 32 mm grid. tools/seat.js works out how far each real piece sits from there (seats.js: one offset per piece,
     in the piece's own axes); this adds those offsets. */
  const seated = (make, seats) => seats ? t => { const D = make(t); D.parts.forEach((p, i) => { if (!seats[i]) return; const d = spinVec(KIT.quat(p), seats[i]); p.p = p.p.map((e, k) => e + d[k]); }); return D; } : make;
  const api = { R, cos, sin, lerp, ease, at, ang, dist, meet, mesh, list, rotation, spinVec, stepView, seated };
  if (typeof module !== 'undefined') module.exports = api; else root.LIB = api;
})(this);

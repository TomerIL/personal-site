/* Every piece in the 34606 box, in millimetres. All sizes were measured on photos of a real box with a ruler beside the pieces, good to about 0.3 mm (only the angled block is an estimate).
   Holes are 32 apart. The pieces themselves are a little smaller than that grid, and the collar of a push-in pin (1.2) fills part of the gap:
   a slim block is 14.8 thick, with a collar 16. tools/seat.js works out where every piece really ends up.
   Local frames: strips run along +x from hole 0; blocks from the centre of unit 0; round things turn about z. */
(function (root) {
  const U = 32;

  /* sz: the size to tell look-alike pieces apart, shown next to the name. ps: how much smaller its picture is drawn than that of its biggest sister. */
  const PARTS = {
    w3: { n: '3-hole strip', g: 'Wood', q: 4, k: 'strip', h: 3, t: 4.9 },
    w4: { n: '4-hole strip', g: 'Wood', q: 2, k: 'strip', h: 4, t: 4.9 },
    w5: { n: '5-hole strip', g: 'Wood', q: 4, k: 'strip', h: 5, t: 4.9 },
    w6: { n: '6-hole strip', g: 'Wood', q: 2, k: 'strip', h: 6, t: 4.9 },
    w7: { n: '7-hole strip', g: 'Wood', q: 2, k: 'strip', h: 7, t: 4.9 },
    w9: { n: '9-hole strip', g: 'Wood', q: 2, k: 'strip', h: 9, t: 4.9 },
    panelW: { n: 'Wooden panel', g: 'Wood', q: 1, k: 'panel', t: 15.3, x: 95, y: 62.5 },   /* the wooden blocks: over: from the last hole to the end, w: width, d: depth. All are about 1.5 mm smaller than the grid */
    b3: { n: 'Slim 3-hole block', sz: '15 mm thick', g: 'Wood', q: 2, k: 'block', h: 3, d: 14.8, w: 30.2, over: 15.4 },
    b2s: { n: 'Slim 2-hole block', sz: '15 mm thick', g: 'Wood', q: 2, k: 'block', h: 2, d: 14.6, w: 30.2, over: 15.35 },
    b2t: { n: 'Thick 2-hole block', sz: '30 mm thick', g: 'Wood', q: 1, k: 'block', h: 2, d: 29.9, w: 30.6, over: 15.55 },
    cube: { n: 'Cube', g: 'Wood', q: 1, k: 'block', h: 1, d: 30.4, w: 30.3, over: 15.55 },
    round: { n: 'Round-top block', g: 'Wood', q: 1, k: 'round', d: 30.7, w: 30.8, foot: 15.2, top: 15.8, arch: 15.6 },
    angled: { n: 'Angled block', g: 'Wood', q: 1, k: 'angled' },
    curved: { n: 'Curved block, black face', g: 'Wood', q: 1, k: 'curved', d: 29.8, foot: 15.2, side: [[0, 0], [30.4, 0], [30.4, 5.7], [28.9, 7.35], [26.2, 9.6], [24.1, 11.2], [22.4, 12.4], [20.9, 13.35], [19.4, 14.2], [17.9, 15.05], [16.4, 15.8], [14.5, 16.7], [12.2, 17.7], [9.5, 18.65], [6.9, 19.4], [4.1, 20], [1.2, 20.35], [.35, 20], [0, 19.1]] },   /* side: outline from the foot, the high end first */

    panelP: { n: 'White panel', g: 'Plates and links', q: 3, k: 'panel', t: 15.1, x: 94.5, y: 62.4, c: 'white' },   /* a hollow tray: flat side up (+z), open side down */
    red5: { n: 'Red 5-hole strip', g: 'Plates and links', q: 4, k: 'strip', h: 5, c: 'red', r: 7, t: 4.5 },
    link2: { n: 'Black 2-hole link', g: 'Plates and links', q: 6, k: 'link', h: 2, c: 'black', r: 10.95, t: 4.4, bar: 7.45, tb: 4 },
    link3: { n: 'Black 3-hole link', g: 'Plates and links', q: 6, k: 'link', h: 3, c: 'black', r: 10.95, t: 4.4, bar: 7.45, tb: 4 },

    gearL: { n: 'Large gear', g: 'Wheels and gears', q: 6, k: 'gear', z: 27, t: 14, hub: 9.1, sink: 0, r: 51, body: 43.2, c: 'yellow' },
    gearS: { n: 'Small gear', g: 'Wheels and gears', q: 10, k: 'gear', z: 9, t: 14, hub: 9.2, sink: .2, r: 19.1, body: 10.6, c: 'green' },
    wheelL: { n: 'Large wheel', sz: '60 mm across', g: 'Wheels and gears', q: 4, k: 'wheel', r: 30, w: 22.2, so: 2.1, stub: 10.2, hub: 17, lugs: 31, in: 1.1, out: 1.6 },
    wheelS: { n: 'Small wheel', sz: '35 mm across', ps: .6, g: 'Wheels and gears', q: 4, k: 'wheel', r: 17.6, w: 13.3, so: 1.5, stub: 10, hub: 10.2, lugs: 18, in: 2.2, out: 1.2 },
    disc: { n: 'White 5-hole disc', g: 'Wheels and gears', q: 4, k: 'disc', c: 'white', r: 24.05, t: 9, rim: 7.4 },   /* t: length of its five tubes; the rim is narrower */
    tyre: { n: 'Black ring', g: 'Wheels and gears', q: 4, k: 'tyre', c: 'black', r: 30.7, ri: 22.5, t: 8.9 },
    pulley: { n: 'Turquoise disc', g: 'Wheels and gears', q: 4, k: 'pulley', c: 'teal', r: 22.75, t: 4.2, peg: 8.2 },
    axle: { n: 'Turquoise rod', g: 'Wheels and gears', q: 4, k: 'axle', c: 'teal', L: 110 },

    bucket: { n: 'Digger bucket', g: 'Special pieces', q: 2, k: 'bucket', c: 'yellow' },
    hook: { n: 'Hook', g: 'Special pieces', q: 2, k: 'hook', c: 'yellow', t: 15.2, r: 9.9, ta: 5, bore: 5.3 },
    crank: { n: 'Crank', g: 'Special pieces', q: 4, k: 'crank', c: 'green', a: 32, r: 10.95, t: 4.6, r2: 6.4, L: 30.5, bore: 5.2 },
    bendy: { n: 'Bendy connector', g: 'Special pieces', q: 3, k: 'bendy', c: 'black', L: 124.3, end: 18.4, plug: 10, r: 4.87, stop: 6.3 },
    spool: { n: 'String spool', g: 'Special pieces', q: 1, k: 'spool', c: 'grey', r: 23.9, t: 30.5, rim: 2.85, drum: 15, neck: 11.1, L: 35.2, bore: 5.2 },

    tube: { n: 'Red tube', g: 'Tubes and spacers', q: 8, k: 'tube', c: 'red', r: 6.34, r2: 5.89, bore: 4.85, L: 30.6 },
    tee: { n: 'Yellow T-tube', g: 'Tubes and spacers', q: 8, k: 'tee', c: 'yellow', r: 7.28, bar: 10, stem: 6.45, end: 7.36, endL: 4.8, bore: 5, L: 31.35 },
    elbow: { n: 'Black elbow', g: 'Tubes and spacers', q: 6, k: 'elbow', c: 'black', r: 6.24, L: 15.2, L2: 11.3, bore: 5.05 },
    ring: { n: 'Orange ring', g: 'Tubes and spacers', q: 14, k: 'ring', c: 'orange', t: 4.5, r: 10.8 },
    pink: { n: 'Pink lamp', g: 'Special pieces', q: 4, k: 'lamp', c: 'pink', r: 10.85, r2: 10.6, t: 14.5, dome: 2.6, tube: 6.35, bore: 5.3 },

    pin: { n: 'Push-in pin', g: 'Fasteners', q: 66, k: 'pin', c: 'dark', L: 20.7, r: 5, collar: 1.2, rc: 6.5 },
    nut: { n: 'Nut', g: 'Fasteners', q: 33, k: 'nut', c: 'black', f: 16.7, t: 8.2 },
    rodS: { n: 'Short threaded rod', sz: '73 mm long', ps: .66, g: 'Fasteners', q: 4, k: 'rod', L: 73, c: 'grey' },
    rodM: { n: 'Medium threaded rod', sz: '88 mm long', ps: .8, g: 'Fasteners', q: 4, k: 'rod', L: 88, c: 'grey' },
    rodL: { n: 'Long threaded rod', sz: '110 mm long', g: 'Fasteners', q: 4, k: 'rod', L: 110.5, c: 'grey' },
    boltS: { n: 'Short bolt', sz: 'shaft 19 mm', g: 'Fasteners', q: 4, k: 'bolt', L: 18.5, c: 'grey' },
    boltM: { n: 'Medium bolt', sz: 'shaft 35 mm', g: 'Fasteners', q: 4, k: 'bolt', L: 34.5, c: 'grey' },
    boltL: { n: 'Long bolt', sz: 'shaft 51 mm', g: 'Fasteners', q: 4, k: 'bolt', L: 51, c: 'grey' },
    blue: { n: 'Blue slotted pin', g: 'Fasteners', q: 6, k: 'blue', L: 39.8, c: 'blue', r: 5, head: 13.8, rh: 13.55 }
  };

  const COLORS = {
    wood: '#e8cdb0', pine: '#e4c19b', white: '#f4f5f2', red: '#d8202a', black: '#25272b', yellow: '#ffbb1b', green: '#6fc22c',
    teal: '#0f8494', orange: '#ff7d1f', pink: '#c2489e', dark: '#53585a', grey: '#737977', blue: '#0d80b8'
  };

  /* Bucket, measured on the real one. Two outer plates (z: pair) share a hole at (0, 0); a single plate near the middle (z: one) has its own hole at (0, 32).
     side: outline of the shell from the top of the back wall; the mouth is open from the 2nd to the 3rd point (the lip). z: half the width. */
  const BUCKET = {
    side: [[16.4, 43.7], [31.5, 43.7], [78.5, -18.7], [45.7, -18.3], [41.9, -18], [38, -17.1], [33.5, -15.3], [29.1, -12.4], [25.9, -9.4], [23.3, -6.2], [21.1, -2.8], [19.4, .8], [18.2, 4.4], [17.4, 8], [17, 12]],
    z: 47, wall: 2.5, pair: [11.3, 15.6], one: [-4.7, -.4], pairY: [-15.1, 15.5], oneY: [20.7, 42.8]
  };

  /* Hook, traced from the photos: outline of the flat part, eye at (0, 0), the load hangs at (0, -37). */
  const HOOK = [[-7.7, -6.2], [-4.8, -11.1], [-2.2, -15.7], [0.3, -20.3], [2.8, -24.9], [4.4, -27.7], [5.4, -29.5], [5.8, -31], [5.7, -32.5], [4.9, -34.4], [3.3, -36], [1.4, -36.9], [-0.8, -37], [-2.9, -36.2], [-4.7, -34.8], [-5.8, -32.7], [-6, -31.2], [-5.8, -29.7], [-6, -28.3], [-7.1, -26.9], [-8.9, -25.8], [-10.8, -25.6], [-12.4, -26.6], [-13.6, -28.3], [-14.3, -30.8], [-14.4, -33.4], [-13.9, -35.8], [-12.9, -38.2], [-11.1, -40.9], [-8.1, -43.4], [-3.7, -45.6], [0.1, -46.6], [3.5, -46.8], [6, -46.1], [8.4, -44.7], [11.1, -42.4], [13.7, -39.1], [15.1, -35.8], [15.8, -32.6], [15.8, -29.5], [14.5, -22.6], [12.6, -12.8], [11.2, -6], [9.7, -1.2], [7.5, -2], [6, -4.5], [3.7, -6.6], [1, -7.4], [-2.1, -7.2], [-4.7, -6]];

  /* Panel holes: three rows of three on half steps, with the in-between columns moved out
     so that every slanted neighbour is again 32 mm away. */
  const PANEL = [];
  for (const x of [-32, 0, 32]) for (const y of [-16, 0, 16]) PANEL.push([x, y]);
  for (const x of [-16, 16]) for (const y of [-11.7, 11.7]) PANEL.push([x, y]);
  const DISC_HOLES = [[0, 0]]; for (const q of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) DISC_HOLES.push([q[0] * 16 * Math.SQRT1_2, q[1] * 16 * Math.SQRT1_2]);   /* four holes 16 mm from the middle */
  /* Large gear: nine holes 16 mm apart on two crossing lines. One of the four arms points exactly at a tooth (tooth 0 lies at angle 0). */
  const GEAR_HOLES = [[0, 0]];
  for (const r of [16, 32]) for (const a of [40, 130, 220, 310]) GEAR_HOLES.push([r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)]);

  /* Which way a placed piece faces, as a quaternion [x,y,z,w].
     o: where the piece's own z axis (its holes) points; a: then turned about world z; w: spin about its own z first; q: given outright. */
  const H = Math.SQRT1_2, FACE = {
    z: [0, 0, 0, 1], '-z': [1, 0, 0, 0], y: [-H, 0, 0, H], '-y': [H, 0, 0, H], x: [0, H, 0, H], '-x': [0, -H, 0, H], back: [0, H, 0, H],
    yz: [-.5, -.5, -.5, .5], /* lies flat, runs along z */ xy: [.5, .5, .5, .5] /* stands up, holes along x */
  };
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const spin = d => [0, 0, Math.sin(d * Math.PI / 360), Math.cos(d * Math.PI / 360)];
  const quat = p => p.q || mul(mul(spin(p.a || 0), FACE[p.o || 'z']), spin(p.w || 0));

  /* The bendy connector, measured: 124 mm from stop disc to stop disc, the first plug at 0 pointing back along its own z, bent in its own xz plane.
     Discs and dome (18 mm at each end) stay straight, the thin tube in between bends.
     bend = degrees of an even arc, or [x, z, angle]: where the other stop disc sits and which way it points (0 = +z, 90 = +x). */
  const bendy = bend => {
    const { L, end: E } = PARTS.bendy, N = 40, l = L - 2 * E, n = 6, M = N - 2 * n, line = (a, d) => Array.from({ length: n }, (_, i) => [a[0] + d[0] * E * i / n, a[1] + d[1] * E * i / n]);
    const whole = (mid, d) => { const e = [mid[M][0] + d[0] * E, mid[M][1] + d[1] * E]; return { pts: [...line([0, 0], [0, 1]), ...mid, ...line(e, [-d[0], -d[1]]).reverse()], end: e, dir: d }; };
    if (!Array.isArray(bend)) { const B = (bend || 0) * Math.PI / 180, mid = []; for (let i = 0; i <= M; i++) { const s = l * i / M; mid.push(Math.abs(B) < 1e-3 ? [0, E + s] : [l / B * (1 - Math.cos(B * s / l)), E + l / B * Math.sin(B * s / l)]); } return whole(mid, [Math.sin(B), Math.cos(B)]); }
    const [x, z, a] = bend, d = [Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)], q = [x - d[0] * E, z - d[1] * E], run = h => { const P = [[0, E], [0, E + h], [q[0] - d[0] * h, q[1] - d[1] * h], q], Q = []; for (let i = 0; i <= M; i++) { const t = i / M, u = 1 - t; Q.push([0, 1].map(k => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k])); } let r = 0; for (let i = 1; i <= M; i++) r += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); return [r, Q]; };
    let lo = 4, hi = 220; if (run(lo)[0] > l + 3) throw Error('the bendy connector is only ' + Math.round(L) + ' mm long and cannot reach ' + [x, z]);
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (run(m)[0] < l) lo = m; else hi = m; } return whole(run(lo)[1], d);
  };

  /* The sets, smallest first, and how many of each piece they hold (read from BRIO's contents pictures; the Creative Set is the list above).
     The Starter Set has its lamps in blue and its discs in red; its two blue plastic blocks are in no build here. */
  const KITS = {
    starter: { n: 'Starter Set', no: '34586', pcs: 49, has: { w7: 1, w5: 2, w3: 2, b2s: 2, disc: 4, pink: 2, ring: 2, nut: 7, tee: 1, crank: 1, boltM: 3, boltL: 2, rodM: 1, pin: 14 } },
    construction: { n: 'Construction Set', no: '34587', pcs: 136, has: { w3: 4, w4: 2, w5: 4, w7: 2, w9: 2, panelP: 3, panelW: 1, b3: 1, b2s: 1, disc: 4, tyre: 4, wheelS: 4, blue: 10, hook: 1, crank: 4, tube: 8, ring: 8, nut: 15, boltS: 4, boltM: 4, boltL: 4, pin: 30, rodS: 2, rodM: 2, rodL: 2 } },
    creative: { n: 'Creative Set', no: '34606', pcs: 271, has: Object.fromEntries(Object.keys(PARTS).map(k => [k, PARTS[k].q])) }
  };
  const api = { U, PARTS, COLORS, BUCKET, PANEL, GEAR_HOLES, DISC_HOLES, HOOK, KITS, quat, mul, bendy };
  if (typeof module !== 'undefined') module.exports = api; else root.KIT = api;
})(this);

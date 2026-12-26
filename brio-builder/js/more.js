/* More builds, designed from the pieces of set 34606. Same format as builds.js. */
(function (root) {
  const node = typeof module !== 'undefined', LIB = node ? require('./lib.js') : root.LIB, KIT = node ? require('./parts.js') : root.KIT, IDEAS = node ? require('./builds.js') : root.IDEAS;
  const X = {
   "stethoscope": {
    "field": "#7fdcc0",
    "ink": "#07241b",
    "does": "pretend play"
   },
   "snail": {
    "field": "#b59dff",
    "ink": "#0c0328",
    "does": "rolls"
   },
   "wheelbarrow": {
    "field": "#7fd069",
    "ink": "#0e2308",
    "does": "rolls and tips"
   },
   "smiths": {
    "field": "#62b6f7",
    "ink": "#031828",
    "does": "hammers"
   },
   "submarine": {
    "field": "#2fc0c6",
    "ink": "#062425",
    "does": "turns"
   },
   "owl": {
    "field": "#8ea6ff",
    "ink": "#030b28",
    "does": "rolls its eyes"
   },
   "cuckoo": {
    "field": "#8ed16f",
    "ink": "#112308",
    "does": "swings"
   },
   "forklift": {
    "field": "#5fd3b3",
    "ink": "#07241c",
    "does": "holds a phone"
   },
   "cablecar": {
    "field": "#ff9a76",
    "ink": "#280d03",
    "does": "glides on a string"
   },
   "cooker": {
    "field": "#ffc04a",
    "ink": "#281b03",
    "does": "pretend play"
   },
   "highwheeler": {
    "field": "#86d67d",
    "ink": "#0b2308",
    "does": "rolls and pedals"
   },
   "flower": {
    "field": "#c3a3ff",
    "ink": "#100328",
    "does": "draws"
   },
   "rover": {
    "field": "#f28b52",
    "ink": "#281003",
    "does": "climbs over books"
   },
   "swingbridge": {
    "field": "#3cc4b4",
    "ink": "#082320",
    "does": "turns"
   },
   "scale": {
    "field": "#ffb0cf",
    "ink": "#280312",
    "does": "weighs"
   },
   "skateboard": {
    "field": "#ffb25c",
    "ink": "#2b1702",
    "does": "rolls and steers"
   },
   "crawler": {
    "field": "#c9d65a",
    "ink": "#1e2304",
    "does": "climbs over books"
   },
   "rabbit": {
    "field": "#f5a9cf",
    "ink": "#3a0b22",
    "does": "hops as it rolls"
   },
   "sailcar": {
    "field": "#62c8ee",
    "ink": "#03222e",
    "does": "sails on your breath"
   },
   "gokart": {
    "field": "#ff7d6e",
    "ink": "#2b0703",
    "does": "steers"
   },
   "clockwork": {
    "field": "#ab9bf7",
    "ink": "#120a36",
    "does": "rolls on gears"
   }
  };
  const add = L => L.forEach(b => { if (X[b.id]) IDEAS.BUILDS.push(Object.assign({}, b, X[b.id])); });
  /* ===== playroom ===== */
  add((() => {
/* Playroom: five builds. A doctor's stethoscope, a snail, a wheelbarrow, an owl and a cooker.
   Pins, plugs and wheel stubs hold most of them together; the wheelbarrow has one bolt, and the owl is bolted wherever something heavy hangs. */
const { list, at, mesh, lerp, sin, cos } = LIB;

/* ---------- Stethoscope: easy, unique ---------- */
function stethoscope(t) {
  const P = list(), B = 118, E = KIT.bendy(B), e = [10 + E.end[1], E.end[0]], d = [cos(B), sin(B)], swing = lerp(-38, 38, t);   /* e: the end of the right arm, d: where it points */
  P.step(1);
  P('tee', [0, 0, 0], [0, 0, 0], { a: -90 });                                                   /* bar across, stem down */
  for (const q of [-1, 1]) P('bendy', [10 * q, 0, 0], [60 * q, 0, 0], { o: q > 0 ? 'x' : '-x', w: 90, bend: B });
  P.step(2);
  for (const q of [-1, 1]) P('pink', [q * (e[0] + 7.25 * d[0]), e[1] + 7.25 * d[1], 0], [q * d[0] * 60, d[1] * 60, 0], { o: 'x', a: q > 0 ? B + 180 : -B });
  /* the lower half turns in the T-tube */
  P.turn([0, 0, 0], 'y', swing, () => {
    const c = [36, -154.7];                                                                     /* corner of the elbow */
    P.step(3);
    P('bendy', [0, -31.4, 0], [0, -60, 0], { o: '-y', bend: [36, 112, 0] });
    P('elbow', [c[0], c[1], 0], [0, -60, 0], { o: '-x' });
    P.step(4);
    P('pin', [c[0], c[1], 15.8], [0, 0, 40]);
    P('disc', [c[0], c[1], 20.9], [0, 0, 60]);
    P('tyre', [c[0], c[1], 20.9], [0, 0, 80]);
  });
  return { parts: P.out };
}

/* ---------- Snail: easy, cool ----------
   The two blocks run in one line from the axle down to the floor. */
function snail(t) {
  const P = list(), g = -t * 360, sl = -17.8, on = k => at([0, 0], k, sl), F = on(128.2), w = 5 * sin(360 * t);   /* F: the front hole, with the eye stalks */
  P.step(1);
  P('b2t', [0, 0, 0], [0, 0, 0], { a: sl });
  P('pin', [...on(48.2), 0], [40 * cos(sl), 40 * sin(sl), 0], { o: 'x', a: sl });
  P('b3', [...on(64.2), 0], [70 * cos(sl), 70 * sin(sl), 0], { o: 'y', a: sl });
  P.step(2);
  for (const q of [1, -1]) { P('pin', [0, 0, 15.6 * q], [0, 0, 40 * q]); P('gearL', [0, 0, 23.2 * q], [0, 0, 60 * q], { a: g * q, o: q > 0 ? '-z' : 'z' }); }
  P.step(3);
  for (const q of [1, -1]) P('pulley', [0, 0, 27.4 * q], [0, 0, 60 * q], { a: (g - 40) * q, o: q > 0 ? 'z' : '-z' });
  const S = [[1, 72 + w], [-1, 108 - w]];
  P.step(4);
  for (const [q, a] of S) { P('pin', [...F, 15.7 * q], [0, 0, 40 * q]); P('link3', [...F, 18.5 * q], [0, 0, 60 * q], { a }); }
  P.step(5);
  for (const [q, a] of S) { const e = at(F, 64, a); P('pin', [...e, 21.3 * q], [0, 0, 50 * q]); P('pink', [...e, 29.2 * q], [0, 0, 70 * q], { o: q > 0 ? '-z' : 'z' }); }
  return { parts: P.out };
}

/* ---------- Wheelbarrow: easy, drives ----------
   Drawn in the bucket's own frame: the hole of the outer plates at (0, 0), the hole of the middle plate at (0, 32), handles along +y, wheels at (0, -64).
   Parked, the leg is 66 high and the wheel 30, which gives the slope of the handles. */
function wheelbarrow(t) {
  const P = list(), OUT = KIT.BUCKET.pair[1], S = OUT + 3.65, F = S + 2.45, park = 90 - Math.asin((66 - 30) / 128) * 180 / Math.PI, th = park - 78 * t, down = k => at([0, 64], k, -90 - park);
  P.turn([0, -64, 0], 'z', th, () => {
    P.step(1);
    P('bucket', [0, 0, 0], [0, 0, 0]);
    for (const q of [1, -1]) P('pin', [0, 0, (OUT + .6) * q], [0, 0, 40 * q]);
    for (const q of [1, -1]) P('w9', [0, -64, S * q], [0, 0, 70 * q], { a: 90 });
    P.step(2);
    P.bolt('boltL', [0, 32], -F, F);
    P.step(3);
    for (const q of [1, -1]) {
      P('pin', [0, 64, (F + .6) * q], [0, 0, 50 * q]);
      P('tee', [0, 64, (F + 11.2) * q], [0, 0, 80 * q], { o: '-x', w: 270, a: -park });
      const f = at([0, 0], 60, -90 - park);
      P('pin', [...down(32), (F + 11.2) * q], [f[0], f[1], 0], { o: 'y', a: -park });
      P('tube', [...down(47.9), (F + 11.2) * q], [f[0] * 1.4, f[1] * 1.4, 0], { o: 'y', a: -park });
    }
    P.step(4);
    for (const q of [1, -1]) P('wheelL', [0, -64, (F + 13.2) * q], [0, 0, 70 * q], { o: q > 0 ? '-z' : 'z', a: -th });
  });
  return { parts: P.out };
}

/* ---------- Owl: medium, moves ---------- */
function owl(t) {
  /* Nothing heavy hangs on a push-in pin: a strip bolted across the back ties the three levels together, the cube is bolted on as the feet,
     and the eyes turn on long bolts that are locked to the eye bar with two nuts each. */
  const P = list(), K = 220, g = t * 360 + 270 - K, EY = 78.05, TOP = 110.05, C = [0, EY], R = [64, EY], L = [-64, EY], brow = 28;
  const gs = mesh(R, 27, g, C, 9), TOOTH = 360 / 27; let gl = mesh(C, 9, gs, L, 27);
  /* both whites hang the same way: the left gear goes in on the tooth that matches the right one best */
  { let best = 1e9, n0 = 0; for (let n = -14; n <= 14; n++) { const d = Math.abs((gl + n * TOOTH - g + 540) % 360 - 180); if (d < best) { best = d; n0 = n; } } gl += n0 * TOOTH; }
  const zf = 7.65, zb = -7.65, face = zf + 4.9, back = zb - 4.9;      /* front and back of the panel, front of the eye bar, back of the strips behind */
  P.step(1);
  P('b3', [-32, 15.1, 0], [0, 0, 0]);
  for (const x of [-32, 32]) P('pin', [x, 30.8, 0], [0, 30, 0], { o: 'y' });
  P('b3', [-32, 46.5, 0], [0, 50, 0]);
  for (const x of [-32, 32]) P('pin', [x, 62.2, 0], [0, 70, 0], { o: 'y' });
  P('panelW', [0, 94.05, 0], [0, 90, 0]);
  P.step(2);
  P('w3', [0, 14.6, zb - 2.45], [0, 0, -60], { a: 90 });
  P('cube', [0, 15.15, 22.6], [0, 0, 60]);
  P.rod('rodS', [0, 15.1], back, 37.8);
  P.step(3);
  for (const q of [-1, 1]) { P('w3', [32 * q, TOP, zb - 2.45], [0, 0, -60], { a: q > 0 ? brow : 180 - brow }); P.bolt('boltM', [32 * q, TOP], zf, back); }
  P.step(4);
  P('pin', [0, 46.5, 8], [0, 0, 50]); P('tee', [0, 46.5, 40], [0, 0, 70], { o: 'x' });
  P.step(5);
  P('w5', [-64, EY, zf + 2.45], [0, 0, 50]);
  { const f = [0, 0, 90]; P('nut', [...C, face], f); P('gearS', [...C, face + 10.9], f, { a: gs }); P('boltL', [...C, face + 18], f, { o: '-z' }); P('nut', [...C, back], [0, 0, -60], { o: '-z' }); }
  for (const x of [-32, 32]) P('pin', [x, EY, face + .6], [0, 0, 60], { bare: 1 });
  P.step(6);
  for (const [c, a] of [[L, gl], [R, g]]) {
    const f = [0, 0, 110], p = at(c, 16, a + K), z = face + 8.2 + 4.5 + .6 + 2.1;      /* middle of the gear */
    P('nut', [...c, face], f); P('ring', [...c, face + 10.45], f);
    P('gearL', [...c, z], f, { a });
    P('pin', [...p, z + 7.6], f, { w: a }); P('disc', [...p, z + 12.7], f, { a: a + K + 135 }); P('tyre', [...p, z + 12.7], f, { a });
    P('boltL', [...c, z + 17.3], f, { o: '-z' });
    P('nut', [...c, zf], [0, 0, -60], { o: '-z' });
  }
  return { parts: P.out };
}

/* ---------- Cooker: hard, stands ---------- */
function cooker(t) {
  /* The worktop hangs between the two side panels on the pins in its short edges, and the panels stand on the floor: every pin is only sheared,
     nothing pushes the sides apart. The oven front is a drawer: door, tray and bar are bolted together and slide out on the floor;
     the bar is wider than the oven and stops against the two sides. */
  const P = list(), d = 78 * t, out = f => P.turn([0, 0, 0], 'x', 0, f, [0, 0, d]), Y = 15.9, W = 80;   /* Y: height of the drawer's bolts, W: middle of the worktop */
  const side = q => { for (const z of [-16, 16]) P('pin', [48.1 * q, W, z], [40 * q, 0, 0], { o: 'x' }); P('panelP', [56.25 * q, 48, 0], [60 * q, 0, 0], q < 0 ? { o: 'xy', a: 180 } : { o: 'xy' }); };   /* flat side out on both sides */
  P.step(1);
  P('panelW', [0, W, 0], [0, 0, 0], { o: 'y' });
  side(-1);
  P.step(2);
  P('pin', [-48, 48, -16], [40, 0, 0], { o: 'x' });
  P('b3', [-32, 48, -16], [60, 0, 0]);
  P.step(3);
  P('pin', [48, 48, -16], [40, 0, 0], { o: 'x' });
  side(1);
  P.step(4);
  P('link3', [-32, W, 33.4], [0, 0, 50]);
  [-32, 0, 32].forEach((x, i) => { P('pin', [x, W, 36.2], [0, 0, 60], { w: [0, 60, 90][i] }); P('ring', [x, W, 39], [0, 0, 80]); });
  P.step(5);
  P('pulley', [-24, W + 10.5, 2.15], [0, 60, 0], { o: 'y', w: 60 });
  P.step(6);
  const h = 115;                                                                                  /* the handle of the pan points to the back */
  const px = 16, pz = -11.7;                                                                      /* the pan sits on the inner hole at the back right, clear of the side panel */
  P('link3', [px, W + 9.9, pz], [0, 50, 0], { o: 'y', w: h });
  P('pin', [px, W + 12.7, pz], [0, 60, 0], { o: 'y' });
  P('disc', [px, W + 17.8, pz], [0, 70, 0], { o: 'y' }); P('tyre', [px, W + 17.8, pz], [0, 80, 0], { o: 'y' });
  P('pin', [px + 11.31, W + 22.9, pz + 11.31], [0, 80, 0], { o: 'y' });
  for (const y of [25.8, 30.3]) P('ring', [px + 11.31, W + y, pz + 11.31], [0, 90, 0], { o: 'y' });  /* the yolk */
  P.step(7);
  out(() => {
    P('b3', [-32, 15.85, 23.8], [0, 0, 0], { hang: 1 });
    for (const x of [-32, 0, 32]) { P('pin', [x, 31.55, 23.8], [0, 50, 0], { o: 'y' }); P('pink', [x, 38.95, 23.8], [0, 70, 0], { o: '-y' }); }
  });
  P.step(8);
  out(() => {
    P('w5', [-64, Y, 33.65], [0, 0, 60]);
    P('panelP', [0, 31.95, 43.65], [0, 0, 80]);
    for (const x of [-32, 32]) P.bolt('boltL', [x, Y], 51.2, 16.4);
  });
  P.step(9);
  out(() => {
    P('cube', [0, Y, 1.2], [0, 0, -70]);
    P('rodL', [0, Y, 29.45], [0, 0, 120]);
    P('nut', [0, Y, -14], [0, 0, -70], { o: '-z' });
    P('nut', [0, Y, 51.2], [0, 0, 60]);
    for (const z of [61.65, 66.15, 70.65]) P('ring', [0, Y, z], [0, 0, 70]);
    P('nut', [0, Y, 72.9], [0, 0, 80]);
  });
  return { parts: P.out };
}

return [
  {
    id: 'stethoscope', name: 'Stethoscope', level: 'easy', kind: 'unique', make: stethoscope, view: [22, 8], rest: .3, move: 'Listen', loop: 0, sec: 2, hold: true, tools: 'None',
    blurb: 'A doctor\'s stethoscope for teddy, with two pink ear cushions and a white disc that listens.',
    steps: [
      ['Two arms', 'Push a bendy connector into each end of the bar of a yellow T-tube. Bend both arms up.'],
      ['Ear cushions', 'Press a pink lamp onto the free end of each arm, open side first. They rest beside the ears, not inside.'],
      ['Long tube', 'Push the third bendy connector into the stem of the T-tube. Press the short arm of a black elbow onto its lower end.'],
      ['Listening disc', 'Push a pin into the open end of the elbow and press the white disc onto it. Stretch a black ring around the disc.']
    ]
  },
  {
    id: 'snail', name: 'Snail', level: 'easy', kind: 'cool', make: snail, view: [28, 10], rest: 0, move: 'Crawl', loop: 1, sec: 9, tools: 'Hammer',
    blurb: 'A snail with eyes on stalks and a big yellow shell that rolls when you push or pull it.',
    steps: [
      ['Body', 'Push a pin into one end of the thick 2-hole block. Press the end of a slim 3-hole block onto it, lying flat. The slim block is the head end and slides along the floor.'],
      ['Shell', 'Push a pin into each side of the thick block, at the hole further from the slim block. Press a large yellow gear onto each, flat side to the wood. Both must turn easily.'],
      ['Spiral', 'Push the two pegs of a turquoise disc into two opposite inner holes of each gear.'],
      ['Eye stalks', 'Push a pin into each side of the slim block, at the front hole, and press a black 3-hole link onto each. Spread them into a V. They fold down when the snail is shy.'],
      ['Eyes', 'Push a pin into the top hole of each link and press a pink lamp onto it, open side first. Tie a string through a free hole of the slim block to take the snail for a walk.']
    ]
  },
  {
    id: 'wheelbarrow', name: 'Wheelbarrow', level: 'easy', kind: 'drives', make: wheelbarrow, view: [35, 20], rest: 0, move: 'Tip', loop: 0, sec: 2, hold: true, tools: 'Hammer, screwdriver, spanner',
    blurb: 'A wheelbarrow with a yellow tray: fill it, lift the long handles, roll it away and tip it out.',
    steps: [
      ['Tray and handles', 'Two outer plates under the bucket share one line of holes. Push a pin into each of them from the outside, up to the collar. Press hole 3 of a 9-hole strip onto each pin, with the short end pointing forward.'],
      ['Lock the tray', 'Push a long bolt through hole 4 of the first strip, the plate near the middle of the bucket and hole 4 of the second strip. Add a nut. Now the tray cannot tilt.'],
      ['Legs', 'Push a pin into hole 5 of each strip from the outside. Press the short bar of a yellow T-tube onto it, stem down. Add a pin and a red tube to each stem.'],
      ['Wheels', 'Snap a large wheel into hole 1 of each strip, from the outside. Set the barrow down and turn the legs until they stand straight.']
    ]
  },
  {
    id: 'owl', name: 'Owl', level: 'hard', kind: 'moves', make: owl, view: [22, 10], rest: 0, move: 'Roll', loop: 1, sec: 7, tools: 'Hammer, spanner, pliers',
    blurb: 'An owl with gears for eyes: turn its green nose and both eyes roll.',
    tip: 'Tighten the nuts behind the eye bar well: they carry the eyes.',
    steps: [
      ['Body', 'Push a pin into the top of a slim 3-hole block at holes 1 and 3 and press the second slim block onto them. Pin the wooden panel on top of that in the same way, lying on its long edge.'],
      ['Back and feet', 'Hold a 3-hole strip upright against the back: hole 1 on the middle hole of the bottom block, hole 3 on the middle hole of the panel\'s bottom row. Stand the cube in front of the bottom block. Push a short threaded rod through cube, block and strip and tighten a nut on both ends.'],
      ['Eyebrows', 'Hold a 3-hole strip behind each top corner of the panel, hole 1 on the corner hole, slanting up and out. Push a medium bolt through the corner hole from the front and tighten a nut behind the strip.'],
      ['Beak', 'Push a pin into the middle hole of the upper slim block. Press the stem of a yellow T-tube onto it.'],
      ['Eye bar and nose', 'Slide a small green gear onto a long bolt, flat side to the bolt head, and screw on a nut until the gear can only just turn. Lay a 5-hole strip across the bottom row of the panel. Push the bolt through hole 3 of the strip, the panel and the strip behind, and tighten a nut at the back. Push a pin through holes 2 and 4 into the panel, so that the strip cannot turn.'],
      ['Eyes', 'Push a pin into one hole of the inner ring of a large gear, on its flat side. Press the middle hole of a white disc onto it so that one of its outer holes lies over the middle of the gear, and stretch a black ring around the disc. Push a long bolt through that outer hole and the gear, add an orange ring and screw on a nut until the gear can only just turn. Push the bolt through an end hole of the eye bar, with the teeth of the gear between the teeth of the nose, and tighten a nut behind. Make the second eye the same way, and turn it until its white hangs like the first before it goes in.']
    ]
  },
  {
    id: 'cooker', name: 'Cooker', level: 'hard', kind: 'stands', make: cooker, view: [-64, 38], rest: .55, move: 'Open', loop: 0, sec: 2, tools: 'Hammer, spanner, pliers',
    blurb: 'A little cooker with an egg in the pan, three knobs to turn and pink muffins on a drawer that slides out of the oven.',
    steps: [
      ['Worktop and left side', 'Push two pins into one short edge of the wooden panel. Press a white panel upright onto them, flat side out, at the outer holes of its top row. The white panel stands on the floor and holds the worktop level.'],
      ['Back bar', 'Stand a slim 3-hole block on its narrow edge and push a pin into one end. Press this pin into the white panel from inside, at the back hole of the middle row.'],
      ['Right side', 'Push two pins into the other short edge of the worktop and one into the free end of the back bar. Press the second white panel onto all three, flat side out.'],
      ['Knobs', 'Hold a black 3-hole link against the front edge of the worktop. Push a pin through each hole into the wood and add an orange ring to each.'],
      ['Hotplate', 'Press one peg of a turquoise disc into the corner hole at the front left of the worktop. The other peg fits the hole diagonally behind it.'],
      ['Frying pan', 'Push a pin through the end of a black 3-hole link into the worktop, at the one of its four inner holes that lies at the back right, with the link pointing to the back as the handle. Press the middle of a white disc onto the pin and put a black ring around the disc. Push a second pin into an outer hole of the disc and slide on two orange rings as the yolk.'],
      ['Muffin tray', 'Stand the other slim 3-hole block on its narrow edge. Pin a pink lamp onto each of the three holes on top, open side down.'],
      ['Drawer front', 'Hold a 5-hole strip in front of the tray and the last white panel in front of the strip, flat side to the front, with its bottom row on the strip. Push a long bolt through the panel, holes 2 and 4 of the strip and the tray, and tighten a nut behind each.'],
      ['Knob', 'Push a long threaded rod through the middle holes of the panel, the strip and the tray. Behind the tray slide on the cube and lock it with a nut. In front add a nut, three orange rings and another nut as the knob. Slide the drawer into the oven until the strip touches both sides.']
    ]
  }
];
  })());

  /* ===== mechanic ===== */
  add((() => {
/* Five machines for BRIO Builder 34606: a movement is the point of each one. All linkages are solved with meet(). */
const { list, at, ang, meet, mesh, cos, sin } = LIB;         /* cos and sin take degrees */

/* ---------- 1. Two smiths (easy) ----------
   The old push toy. Both smiths are pinned to both strips, a parallelogram, so they always lean the same way:
   one hammer comes down while the other goes up. 0,0 is the middle of the wheel. */
function smiths(t) {
  /* how far a smith leans until the end of the hammer head touches the wheel */
  const gap = f => Math.min(...[-7, -3.5, 0, 3.5, 7].map(k => Math.hypot(-64 + (47.7 + k) * cos(f) + 54 * sin(f), 54 * cos(f) - (47.7 + k) * sin(f))));
  let most = 17; while (gap(most) > 30.4) most += .05;
  const P = list(), f = most * cos(360 * t), X = [-64, 64], red = [32 * sin(f), 32 * cos(f)];
  const smith = fn => X.forEach(x => P.turn([x, 0, 0], 'z', -f, () => fn(x, -Math.sign(x))));                /* turns about its lower pin */
  P.step(1);
  P('w7', [-96, 0, -10.5], [0, 0, 0]);
  P('wheelL', [0, 0, 4], [0, 0, 80], { o: '-z' });
  P.step(2);
  X.forEach(x => P('pin', [x, 0, -8], [0, 0, 40]));
  smith(x => P('b3', [x, 0, 0], [0, 0, 80], { a: 90 }));
  P.step(3);
  X.forEach(x => P('pin', [x + red[0], red[1], -8], [0, 0, -40]));
  P('red5', [-64 + red[0], red[1], -10.5], [0, 0, -80]);
  P.step(4);                                              /* faces first: the stub of a wheel runs past the middle of a slim block, a pin from the side does not */
  smith(x => P('wheelS', [x, 64, 15.5], [0, 0, 70], { o: '-z' }));
  P.step(5);
  smith((x, q) => P('pin', [x + 16 * q, 64, 0], [25 * q, 0, 0], { o: 'x' }));
  smith((x, q) => P('tee', [x + 47.7 * q, 64, 0], [12.5 * q, 0, 0], { a: q > 0 ? 180 : 0 }));
  return { parts: P.out };
}

/* ---------- 2. Dizzy rabbit (medium) ----------
   The eyes are two meshed gears. The stub of each small wheel goes through hole 4 of a long strip into its gear, so the pupil is
   crank pin and handle in one. The strips meet at the nose: nose, eyes and ears can only move together. 0,0 is the middle of the wooden panel. */
function rabbit(t) {
  const P = list(), g = t * 360 + 90, L = [-48, 64], E = [48, 64];            /* starts with the ears wide open */
  const pl = at(L, 16, g + 90), pr = [-pl[0], pl[1]];     /* pupils: the 45 degree hole on the left, the 135 degree hole on the right, true mirror images */
  const n = meet(pl, 96, pr, 96, -1), tl = at(n, 192, ang(n, pl)), tr = at(n, 192, ang(n, pr));
  P.step(1);                                              /* head: the blocks stand one hole higher than the panel, so no two pins meet inside the wood */
  P('panelW', [0, 0, -8], [0, 0, 0], { a: 90 });
  for (const q of [1, -1]) { for (const y of [32, 0]) P('pin', [32 * q, y, -8], [40 * q, 0, 0], { o: 'x' }); P('b3', [48 * q, 0, -8], [80 * q, 0, 0], { a: 90 }); }
  P.step(2);
  for (const p of [[0, 0], [-16, -32], [16, -32]]) P('pin', [...p, -16], [0, 0, -40]);
  P('panelP', [0, -32, -24], [0, 0, -60], { a: 90 });
  for (const x of [-16, 16]) P('pin', [x, -64, -32], [0, 0, -80]);
  P('b2t', [-16, -64, -48], [0, 0, -100]);
  for (const x of [-16, 16]) P('pin', [x, -80, -48], [0, -40, 0], { o: 'y' });
  P('panelP', [0, -88, -16], [0, -80, 0], { o: 'yz' });
  P.step(3);
  P('pin', [...L, 0], [0, 0, 40]); P('gearL', [...L, 8], [0, 0, 80], { a: g + 45 });
  P('ring', [...E, 2.5], [0, 0, 40]); P('pin', [...E, 5], [0, 0, 50]); P('gearL', [...E, 13], [0, 0, 80], { a: -g - 45 });
  P.step(4);
  P('w7', [...n, 18.5], [0, 0, 60], { a: ang(n, pl) }); P('wheelS', [...pl, 28.5], [0, 0, 100], { o: '-z' });
  P.step(5);
  P('pin', [...n, 21], [0, 0, 40]); P('w7', [...n, 23.5], [0, 0, 70], { a: ang(n, pr) });
  P('wheelS', [...pr, 33.5], [0, 0, 110], { o: '-z' }); P('pink', [...n, 32.5], [0, 0, 110]);
  P.step(6);
  P('pin', [...tl, 21], [0, 0, 40]); P('pin', [...tr, 26], [0, 0, 40]); P('pink', [...tl, 27.5], [0, 0, 80]); P('pink', [...tr, 32.5], [0, 0, 80]);
  return { parts: P.out };
}

/* ---------- 3. Cuckoo clock (medium) ----------
   One 6-hole strip hangs on the rod behind the dial. Its long lower end is the pendulum, its short upper end carries the cuckoo.
   The gable slopes at 60 degrees: then 64 mm along the strip is 32 mm across, and everything stays on the grid. 0,0 is the rod. */
function clock(t) {
  /* The house stands on a second white panel. Two wooden legs are bolted to the house and clamped to the lower panel by two long threaded rods,
     which also carry a slim block in front and one behind, so the clock stands on a sled. The pendulum wheel hangs behind its strip,
     clear of the nuts at the back of the panels. */
  const P = list(), a = 27 * cos(360 * t), top = 16 + 32 * Math.sqrt(3), Z = -35.8;     /* Z: front face of the pendulum strip */
  const zp = 7.55, zl = zp + 4.9, yf = -144, low = -128;                                 /* front of the panels, front of the legs, the foot rods, the lower panel */
  P.step(1);
  P('panelP', [0, 0, 0], [0, 0, 0]); P('panelP', [0, low, 0], [0, 0, 0]);
  for (const x of [-32, 32]) { P('w5', [x, -16, zp + 2.45], [0, 0, 70], { a: -90 }); P.bolt('boltM', [x, -16], zl, -zp); P('pin', [x, low + 16, zl + .6], [0, 0, 50], { bare: 1 }); }
  P.step(2);
  P('b3', [-32, yf, zl + 7.4], [0, 0, 60]);
  for (const x of [-32, 32]) { for (const z of [-9.8, -14.3]) P('ring', [x, yf, z], [0, 0, -40]); P('tube', [x, yf, -31.85], [0, 0, -60]); }
  P('b3', [-32, yf, -54.55], [0, 0, -80]);
  for (const x of [-32, 32]) { P('rodL', [x, yf, -18.8], [0, 0, 130]); P('nut', [x, yf, zl + 14.8], [0, 0, 80]); P('nut', [x, yf, -61.95], [0, 0, -100], { o: '-z' }); }
  P.step(3);
  P('rodL', [0, 0, 2], [0, 0, 130]); P('nut', [0, 0, -7.6], [0, 0, -60], { o: '-z' }); P('nut', [0, 0, 7.6], [0, 0, 60]);
  P('tee', [0, 0, -25.8], [0, 0, -60], { o: 'y', a: -90 });                                      /* its bar holds the strip away from the house */
  P.turn([0, 0, 0], 'z', a, () => { P('w6', [0, -96, Z - 2.5], [0, 0, -90], { a: 90 }); P('wheelL', [0, -96, Z - 4.9 - 13.2], [0, 0, -120]); });
  P('nut', [0, 0, Z - 4.9], [0, 0, -130], { o: '-z' });
  P.step(4);
  P.turn([0, 0, 0], 'z', a, () => {
    P('round', [0, 64, Z + 15.35], [0, 0, 12.5]);
    P.bolt('boltL', [0, 64], Z + 30.7, Z - 4.9);
    P('pin', [-16, 64, Z + 15.35], [-40, 0, 0], { o: 'x' }); P('tube', [-32, 64, Z + 15.35], [-70, 0, 0], { o: 'x' });
  });
  P.step(5);
  P('pin', [32, 16, zp + .6], [0, 0, 40]); P('w3', [32, 16, zp + 3.65], [0, 0, 70], { a: 120 });
  P('pin', [-32, 16, zp + .6], [0, 0, 40]); P('ring', [-32, 16, zp + 3.45], [0, 0, 55]); P('w3', [-32, 16, zp + 8.55], [0, 0, 70], { a: 60 });
  P('pin', [0, top, zp + 11.6], [0, 0, 50], { bare: 1 });
  P.step(6);
  for (const z of [18, 22.5, 27]) P('ring', [0, 0, z], [0, 0, 80]);
  P('gearL', [0, 0, 31.4], [0, 0, 100], { a: 45 });
  P('link2', [0, 0, 40.5], [0, 0, 120], { a: 150 }); P('link2', [0, 0, 44.9], [0, 0, 140], { a: 40 }); P('nut', [0, 0, 47.1], [0, 0, 160]);
  return { parts: P.out };
}

/* ---------- 4. High wheeler (hard) ----------
   The big front wheel is a pair of large gears, one on each side of the thick block. Each leg is a crank and rocker:
   hip, thigh 64, lower leg 96, pedal on an outer hole of the gear. 0,0 is the front axle, the front points to +x.
   The small wheel hangs a little lower than the gears, so the whole bicycle leans forward by 2 degrees.
   One pass is three turns: then the small wheel has made five and the loop closes without a jump. */
function wheeler(t) {
  const P = list(), roll = -t * 1080, small = -t * 1800, hip = [-32, 95.6], shoulder = [-32, 127.6], up = [122, 38];
  const bone = k => [-48 - 16 * k, 59.5 - 16 * Math.sqrt(3) * k], axle = bone(3);                               /* holes of the back bone, 60 degrees down */
  const leg = q => { const foot = at([0, 0], 32, roll + 45 + (q > 0 ? 0 : 180)); return { foot, knee: meet(hip, 64, foot, 96, 1) }; };
  P.turn([0, 0, 0], 'z', -2, () => {
    P.step(1);
    P('b2t', [-32, 0, 0], [0, 0, 0]);
    for (const x of [-32, 0]) P('pin', [x, 16, 0], [0, 40, 0], { o: 'y' });
    P('panelW', [-32, 47.8, 0], [0, 90, 0]);
    P.step(2);
    P('pin', [...bone(0), 8.2], [0, 0, 40]); P('pin', [...bone(1), 8.2], [0, 0, 40]); P('link3', [...bone(0), 11], [0, 0, 60], { a: -120 });
    P('pin', [...bone(2), 13.8], [0, 0, 70]); P('link3', [...bone(1), 16.6], [0, 0, 90], { a: -120 });
    P.step(3);
    for (const z of [12.2, 7.7, 3.2]) P('ring', [...axle, z], [0, 0, -60]);
    P('disc', [...axle, -3.6], [0, 0, -80], { a: small }); P('tyre', [...axle, -3.6], [0, 0, -100], { a: small });
    P.bolt('boltM', axle, 18.8, -8.1);
    P.step(4);
    for (const q of [1, -1]) { P('pin', [0, 0, 15.6 * q], [0, 0, 50 * q]); P('gearL', [0, 0, 23.2 * q], [0, 0, 80 * q], { a: roll - 5 * q, o: q > 0 ? '-z' : 'z' }); }   /* flat side to the block */
    P.step(5);
    P('pin', [-32, 79.6, 0], [0, 40, 0], { o: 'y' }); P('b2s', [-32, 95.6, 0], [0, 70, 0], { o: 'xy' });
    P('pin', [-32, 143.6, 0], [0, 90, 0], { o: 'y' }); P('cube', [-32, 159.8, 0], [0, 110, 0]); P('wheelS', [-32, 183.4, 0], [0, 130, 0], { o: '-y' });
    P('pin', [-16, 159.8, 0], [50, 0, 0], { o: 'x' }); P('ring', [-13.2, 159.8, 0], [80, 0, 0], { o: 'x' });
    P.step(6);
    [1, -1].forEach((q, i) => {
      const hand = at(shoulder, 64, up[i]);
      P('pin', [...shoulder, 15.7 * q], [0, 0, 40 * q]); P('link3', [...shoulder, 18.5 * q], [0, 0, 70 * q], { a: up[i] });
      P('pin', [...hand, 21.3 * q], [0, 0, 90 * q]); P('ring', [...hand, 24.1 * q], [0, 0, 110 * q]);
    });
    P.step(7);
    P('rodS', [...hip, 0], [0, 0, 90]);
    for (const q of [1, -1]) { for (const z of [17.4, 21.9]) P('ring', [...hip, z * q], [0, 0, 60 * q]); P('link3', [...hip, 26.4 * q], [0, 0, 80 * q], { a: ang(hip, leg(q).knee) }); P('nut', [...hip, 28.6 * q], [0, 0, 100 * q], { o: q > 0 ? 'z' : '-z' }); }
    P.step(8);
    for (const q of [1, -1]) {
      const { foot, knee } = leg(q);
      P('pin', [...knee, 29.9 * q], [0, 0, 40 * q]); P('pin', [...foot, 25.9 * q], [0, 0, 50 * q]); P('ring', [...foot, 28.7 * q], [0, 0, 60 * q]);   /* the ring lifts the leg over the teeth */
      P('w4', [...knee, 33.4 * q], [0, 0, 80 * q], { a: ang(knee, foot) });
    }
  });
  return { parts: P.out };
}

/* ---------- 5. Flower machine (hard) ----------
   Designed flat: x to the right, y to the back, z up, table top at z = 0. S the paper gear, M the middle shaft, K the crank shaft.
   Two steps of 9 into 27 teeth: the paper turns once while the crank turns nine times, the same way round.
   The arm is a crank and rocker, so the pen draws one long loop per turn of the handle, nine loops around the paper. */
function flower(t) {
  const S = [0, 0], M = [64, 0], K = [128, 0], POST = [0, 112], ONCE = -360;
  const arm = s => { const c = at(K, 32, 9 * ONCE * s + 90), j = meet(c, 192, POST, 128, 1), a = ang(c, j); return { c, j, a, pen: at(c, 128, a), pin: at(c, 96, a) }; };     /* s: part of one turn of the paper */
  const P = list(), k = 9 * ONCE * t, m = mesh(K, 9, k, M, 27), m2 = m + 3, paper = mesh(M, 9, m2, S, 27), A = arm(t);
  P.step(1);
  P('panelP', [32, 0, -7.6], [0, 0, 0]); P('panelP', [128, 0, -7.6], [60, 0, 0]);
  for (const x of [32, 96]) P('pin', [x, 0, -15.7], [0, 0, -40]);
  P('w4', [32, 0, -18.8], [0, 0, -70]);
  P.step(2);
  for (const x of [0, 160]) for (const y of [16, -16]) P('pin', [x, y, -15.7], [0, 0, -40]);
  P('w7', [0, -80, -18.8], [0, 0, -70], { a: 90 }); P('w6', [160, -80, -18.8], [0, 0, -70], { a: 90 });
  P.step(3);
  for (const p of [[0, -80], [160, -80], [160, 80]]) P('pin', [...p, -21.8], [0, 0, -50]);
  P('pin', [...POST, -15.7], [0, 0, 50]);
  for (const p of [[0, -80], [160, -80], [160, 80]]) P('tee', [...p, -53.8], [0, 0, -90], { o: '-x' });
  P('tee', [...POST, -52.6], [0, 0, -90], { o: '-x' });
  P.step(4);
  P('ring', [...M, -23.5], [0, 0, -50]); P('nut', [...M, -25.7], [0, 0, -60], { o: '-z' }); P('gearL', [...M, -36], [0, 0, -80], { a: m, o: '-z' }); P('nut', [...M, -43], [0, 0, -110], { o: '-z' });
  P('rodM', [...M, -12.9], [0, 0, 150]);
  P('nut', [...M, 0], [0, 0, 60]); P('gearS', [...M, 10.4], [0, 0, 80], { a: m2 }); P('nut', [...M, 17.2], [0, 0, 110]);
  P.step(5);
  P('ring', [...K, -23.5], [0, 0, -50]); P('nut', [...K, -25.7], [0, 0, -60], { o: '-z' }); P('gearS', [...K, -36.1], [0, 0, -80], { a: k, o: '-z' }); P('nut', [...K, -42.9], [0, 0, -110], { o: '-z' });
  P('rodM', [...K, -8.3], [0, 0, 150]);
  P('nut', [...K, 0], [0, 0, 60]); for (const z of [10.5, 15, 19.5]) P('ring', [...K, z], [0, 0, 80]);
  P('crank', [...K, 21.7], [0, 0, 110], { a: ang(K, A.c) }); P('nut', [...K, 26.3], [0, 0, 140]);
  P.step(6);
  P('ring', [...S, 2.3], [0, 0, 40]); P('pin', [...S, 5.1], [0, 0, 50]); P('gearL', [...S, 7.8], [0, 0, 80], { a: paper });
  P.step(7);
  P('b2s', [...POST, .2], [0, 0, 70], { o: '-x' }); P('pin', [...POST, 48.2], [0, 0, 90]); P('w5', [...POST, 51.3], [0, 0, 110], { a: ang(POST, A.j) });
  P.step(8);
  P('pin', [...A.c, 53], [0, 0, 40]); P('pin', [...A.j, 54.3], [0, 0, 40]); P('w7', [...A.c, 56.6], [0, 0, 70], { a: A.a }); P('tube', [...A.c, 74.4], [0, 0, 100]);
  P.step(9);
  P('pin', [...A.pin, 59.6], [0, 0, 40]); P('b2t', [...A.pin, 75.2], [0, 0, 70], { a: A.a }); P('axle', [...A.pen, 70.6], [0, 0, 160]);
  /* what the pen has drawn so far, turning with the paper. The number of points stays the same; the rest waits at the pen */
  const N = 153, pts = [];
  for (let i = 0; i <= N; i++) { const s = Math.min(i / N, t), p = arm(s).pen; pts.push([...at(S, Math.hypot(...p), ang(S, p) + ONCE * (t - s)), 15.4]); }
  return { parts: P.out, lay: true, rope: { pts, s: 9 } };
}

return [
  {
    id: 'smiths', name: 'Two smiths', level: 'easy', kind: 'moves', make: smiths, view: [18, 12], rest: .25, move: 'Hammer', loop: 1, sec: 1.6, hold: true, tools: 'Hammer',
    blurb: 'A hand toy with two smiths who hammer on a wheel in turns when you rock one of them.',
    steps: [
      ['The wheel', 'Snap a large wheel into the middle hole of a 7-hole strip, hole 4. The smiths will hammer on it.'],
      ['Two smiths', 'Push a pin into holes 2 and 6, on the side of the wheel. Press the lowest hole of a slim 3-hole block onto each pin. One pin is enough, because the smiths must lean.'],
      ['The red strip', 'Push a pin into the back of each smith, at the middle hole. Press the two end holes of a red strip onto these pins. Now both smiths always lean the same way.'],
      ['Faces', 'Snap a small wheel into the top hole of each smith, from the front.'],
      ['Hammers', 'Push a pin into the inner side of each smith, at the top, and slide a yellow T-tube onto it with the short bar upright. Hold one end of the long strip and rock a smith to and fro.']
    ]
  },
  {
    id: 'dizzyrabbit', name: 'Dizzy rabbit', level: 'medium', kind: 'cool', make: rabbit, view: [16, 7], rest: .78, move: 'Wind', loop: 1, sec: 4, tools: 'Hammer',
    blurb: 'Wind one pupil of this rabbit and its eyes roll, its ears wag and its nose twitches.',
    steps: [
      ['A wide head', 'Stand the wooden panel upright and push two pins into each long side, at the top and the middle hole. Press the two lower holes of a slim 3-hole block onto each pair. The blocks now stand higher than the panel.'],
      ['Body and foot', 'Pin a white panel upright to the back of the head, with one pin in its top row and two in its middle row. Pin the thick 2-hole block to the back of this panel, at the lowest row. Pin a second white panel flat under the block, so that it sticks out to the front.'],
      ['Eyes', 'Push a pin into the top hole of each slim block, the right one through an orange ring. Slide a large gear onto each pin and let the teeth mesh.'],
      ['First ear', 'Hold a 7-hole strip in front of the left eye. Push the stub of a small wheel through hole 4 of the strip into one of the four inner holes of the gear.'],
      ['Second ear and nose', 'Push a pin into the lowest hole of the first strip and press the second 7-hole strip onto it. Fix hole 4 of this strip to the right eye with a small wheel, as a mirror image. Slide a pink spacer onto the pin as the nose.'],
      ['Ear tips', 'Push a pin into the top hole of each ear and slide a pink spacer onto it. Then take one black wheel and wind it round.']
    ]
  },
  {
    id: 'cuckoo', name: 'Cuckoo clock', level: 'medium', kind: 'stands', make: clock, view: [-26, 9], rest: .05, move: 'Swing', loop: 1, sec: 1.6, tools: 'Spanner, pliers',
    blurb: 'A clock with hands you can set and a cuckoo that peeps over the roof when the pendulum swings.',
    steps: [
      ['House and legs', 'Lay two white panels flat, one below the other, flat side up. Lay a 5-hole strip down each side, with hole 1 on a bottom corner hole of the upper panel and holes 4 and 5 on the corner holes of the lower panel. Push a medium bolt through hole 1 of each strip and the upper panel and tighten a nut behind. Push a pin through hole 4 of each strip into the lower panel.'],
      ['Feet', 'Stand the clock up. Push a long threaded rod through hole 5 of each leg and the bottom corner of the lower panel. In front, slide a slim 3-hole block onto both rods, standing on its narrow edge, and add a nut to each. Behind, slide two orange rings and a red tube onto each rod, then the second slim block and two more nuts. Tighten all four nuts.'],
      ['The pendulum', 'Push the last long threaded rod through the middle hole of the upper panel and lock it with one nut behind and one in front. Snap a large wheel into the last hole of a 6-hole strip. Slide the short bar of a yellow T-tube onto the back of the rod, stem down, and then the strip, at hole 3 from the free end, with the wheel facing away from the house. Add a nut and leave it loose, so that the strip swings freely.'],
      ['The cuckoo', 'Swing the strip to one side and hold the round-top block against its top hole, on the side of the house. Push a long bolt through the block and the strip and tighten a nut behind. Push a pin into the left side of the block and slide a red tube onto it as the beak.'],
      ['Roof', 'Push a pin into both top corner holes of the upper panel. Press a 3-hole strip onto the right one and slope it up to the middle. Slide an orange ring onto the left pin, press the other 3-hole strip onto it and slope it up as well. Push a pin through both strips where they cross.'],
      ['Dial and hands', 'From the front, slide three orange rings onto the rod, then a large gear with its flat side to the front and two black 2-hole links. Tighten a nut on top, so that the hands keep their time.']
    ]
  },
  {
    id: 'highwheeler', name: 'High wheeler', level: 'hard', kind: 'drives', make: wheeler, view: [32, 11], rest: .1, move: 'Ride', loop: 1, sec: 7.5, tools: 'Screwdriver, spanner',
    blurb: 'A penny-farthing, the old high bicycle, with a rider who pedals like mad, arms in the air, when you push it along.',
    steps: [
      ['The frame', 'Lay the thick 2-hole block down and push two pins into the top. Press a long edge of the wooden panel onto them, at its middle hole and its front hole.'],
      ['The back bone', 'On one side of the panel, push a pin into the lower back corner hole and one into the upper of the two in-between holes next to it. Press the first two holes of a black 3-hole link onto them, so that it points down and back. Push a pin into its last hole and add a second link outside, one hole further down.'],
      ['The small wheel', 'Put the black ring around a white disc. Push a medium bolt through the last hole of the back bone and slide on three orange rings and the disc. Add a nut, but let the wheel turn freely.'],
      ['The big wheel', 'Push a pin into each side of the thick block, at the front hole. Press a large gear onto each pin, flat side to the wood.'],
      ['The rider', 'Push a pin into the top of the panel, at the middle hole, and stand a slim 2-hole block on it with its wide face to the front. Pin the cube on top as the head. Snap a small wheel onto it as the hat and pin an orange ring to the front as the nose.'],
      ['Arms', 'Pin a black 3-hole link to each side of the body, at its upper hole. Throw one arm back and the other one forward. Pin an orange ring to each end as a hand.'],
      ['Thighs', 'Push a short threaded rod through the lower hole of the body. On each side, slide on two orange rings and a black 3-hole link and add a nut. Leave the thighs loose enough to swing.'],
      ['Lower legs', 'Push a pin into the free end of each thigh and one into an outer hole of each gear, from the outside. Slide an orange ring onto the pin in the gear. Press the ends of a 4-hole strip onto both pins. One pedal must be up when the other one is down.']
    ]
  },
  {
    id: 'flower', name: 'Flower machine', level: 'hard', kind: 'unique', make: flower, view: [-20, 42], rest: 1, move: 'Draw', loop: 1, sec: 14, tools: 'Spanner, pliers',
    blurb: 'Turn the handle nine times and this machine draws a flower on a slowly turning sheet of paper.',
    steps: [
      ['The table', 'Lay two white panels side by side with their short edges together. Join them from below with a 4-hole strip and two pins, at holes 1 and 3. Hole 1 goes under the middle of the left panel.'],
      ['Two feet', 'From below, pin a 7-hole strip across the left end and a 6-hole strip across the right end. Use holes 3 and 4 of each strip. The long end of the 7-hole strip points to the back.'],
      ['Legs', 'Pin a yellow T-tube under each end of the two strips, with the bar at the bottom. At the back left, push the pin in from above and let half of it stick out at the top.'],
      ['The middle shaft', 'Lock a large gear between two nuts near the lower end of a medium threaded rod, flat side down, and add an orange ring above them. Push the rod up through hole 2 of the 4-hole strip and lock a small gear between two nuts above the table, flat side up. Tighten both pairs hard, but let the rod turn easily.'],
      ['The crank shaft', 'Do the same at hole 4, with a small gear below the table, flat side down, that meshes with the large one. Above the table come a nut, three orange rings, a green crank and another nut. Lock the crank hard as well.'],
      ['The paper gear', 'Push a pin through an orange ring into the left middle hole of the table. Press a large gear onto it, flat side up, so that it meshes with the small gear.'],
      ['The post', 'Stand a slim 2-hole block on the pin at the back left. Push a pin into its top and lay hole 1 of a 5-hole strip on it.'],
      ['The arm', 'Push a pin into the tube of the crank and one into the last hole of the 5-hole strip. Press the two end holes of a 7-hole strip onto them. Slide a red tube onto the pin at the crank as the handle.'],
      ['The pen', 'Pin the thick 2-hole block onto hole 4 of the arm, counted from the handle, so that its other hole is above hole 5. Tape a round piece of paper, 8 cm wide, onto the gear and put a felt pen where the picture shows the turquoise rod. For a star, join the arm to the 5-hole strip at hole 6 instead of 7.']
    ]
  }
];
  })());

  /* ===== vehicles ===== */
  add((() => {
/* Five builds: submarine, forklift phone stand, cable car, Mars rover, swing bridge */
const { list, at, ang, meet, lerp, rotation, spinVec, R } = LIB;

/* ---------- Submarine: hull along x, nose towards +x ---------- */
function submarine(t) {
  const P = list(), g = t * 360;
  P.step(1);
  P('b2t', [0, 0, 0], [0, 0, 0]);
  P('pin', [48, 0, 0], [40, 0, 0], { o: 'x' });
  P('round', [64, 0, 0], [70, 0, 0], { a: -90 });
  P.step(2);
  P('pin', [0, 16, 0], [0, 40, 0], { o: 'y' });
  P('cube', [0, 32, 0], [0, 70, 0]);
  P.step(3);
  for (const x of [0, 32]) { P('blue', [x, 0, 16], [0, 0, 60], { o: '-z' }); P('ring', [x, 0, -18.5], [0, 0, -60]); }
  P.step(4);
  P('pin', [-16, 0, 0], [-40, 0, 0], { o: 'x' });
  P.turn([-48, 0, 0], 'x', 2 * g, () => P('tee', [-48, 0, 0], [-70, 0, 0]));         /* tail: turns on its pin like a propeller */
  P.step(5);
  P('pin', [0, 48, 0], [0, 40, 0], { o: 'y' }); P('tube', [0, 64, 0], [0, 60, 0], { o: 'y' });
  P('pin', [0, 80, 0], [0, 70, 0], { o: 'y' });
  P.turn([0, 95.4, 0], 'y', g, () => P('elbow', [0, 95.4, 0], [0, 80, 0], { a: -90 }));   /* periscope */
  return { parts: P.out };
}

/* ---------- Forklift that holds a phone: front towards +x ----------
   Built level, then tipped back 2 degrees: the front stands on small wheels (radius 17.6), the back on the round ends of the side strips (14.5).
   flat = the second, flatter setting: the lower ends of the black struts one hole further back. */
function forkliftPose(t, flat) {
  const P = list(), lean = flat ? 120 : 104.4775, M = [32, 0], S = [-64, 0], H = at(M, 64, lean), T = meet(S, 64, H, 64, 1), top = at(M, 128, lean), foot = flat ? [-32, 0] : [0, 0];
  const tilt = Math.asin(3.1 / 97) / R, roll = -t * 360 + 45 - tilt;
  P.turn([0, 0, 0], 'z', tilt, () => {
    P.step(1);
    P('panelW', [0, 0, 0], [0, 0, 0], { o: 'y' });
    for (const q of [1, -1]) {
      P('red5', [...M, 34.5 * q], [0, 0, 60 * q], { a: lean });
      P('wheelS', [...M, 45 * q], [0, 0, 90 * q], { o: q > 0 ? '-z' : 'z', a: roll });
    }
    P.step(2);
    for (const q of [1, -1]) { for (const x of [0, -32]) P('pin', [x, 0, 32 * q], [0, 0, 50 * q]); P('w3', [...S, 34.5 * q], [0, 0, 70 * q]); }
    P.step(3);
    for (const q of [1, -1]) { P('pin', [...H, 37 * q], [0, 0, 50 * q]); P('link3', [...foot, 40 * q], [0, 0, 80 * q], { a: ang(foot, H) }); }
    P.step(4);
    for (const q of [1, -1]) {
      P('pin', [...S, 37 * q], [0, 0, 50 * q]); P('w3', [...S, 39.5 * q], [0, 0, 70 * q], { a: ang(S, T) });
      P('pin', [...T, 42.5 * q], [0, 0, 60 * q]); P('link3', [...T, 46 * q], [0, 0, 90 * q], { a: ang(T, H) });
    }
    P('wheelS', [-32, 15.5, 0], [0, 90, 0], { o: '-y' });
    P.step(5);
    for (const q of [1, -1]) P('tube', [...top, 16 * q], [0, 60, 0]);
    P.rod('rodM', top, -37, 37);
    P.step(6);
    for (const z of [16, -16]) { P('pin', [48, 0, z], [40, 0, 0], { o: 'x' }); P('ring', [50.5, 0, z], [60, 0, 0], { o: 'x' }); P('tube', [69, 0, z], [80, 0, 0], { o: 'x' }); }
  });
  return { parts: P.out };
}
const forklift = t => forkliftPose(t, false);

/* ---------- Cable car: hangs from a string that runs on the orange rings of two pulleys ---------- */
function cableCar(t) {
  const P = list(), A = [-112, 118], L = 236, r = 10.8, s = lerp(24, -24, t), slope = lerp(4, -4, t), roll = -s / r / R;   /* A: far end of the string, L: from there to the spool, s: place of the car */
  const on = (x, y) => { const v = spinVec(rotation('z', slope), [x, y, 0]); return [A[0] + v[0], A[1] + v[1], 0]; };
  const cx = 112 + s, axle = on(cx, r);
  P.turn([0, 0, 0], 'z', slope, () => {
    P.step(1);
    P('panelP', [0, 16, 29], [0, 0, 0]);
    for (const x of [-32, 32]) { for (const y of [0, 32]) P('pin', [x, y, 21], [0, 0, -40]); P('red5', [x, 0, 18.5], [0, 0, -70], { a: 90 }); }
    P.step(2);
    P('b3', [-32, 0, 0], [0, 0, -80], { o: '-y' });
    P.step(3);
    for (const x of [-32, 32]) { P('red5', [x, 0, -18.5], [0, 0, -50], { a: 90 }); P('pin', [x, 0, -21], [0, 0, -70]); }
    P('panelP', [0, 16, -29], [0, 0, -100]);
    P.step(4);
    for (const q of [1, -1]) { for (const x of [-32, 32]) P('pin', [x, 96, 21 * q], [0, 0, 50 * q]); P('w3', [-32, 96, 23.5 * q], [0, 0, 80 * q]); }
    P.step(5);
    for (const x of [-32, 32]) {
      for (const [k, z] of [['ring', 12.4], ['disc', 5.6], ['ring', -1.2], ['disc', -7.9]]) P(k, [x, 128, z], [0, 70, 0], k === 'disc' ? { a: roll } : {});
      P.bolt('boltL', [x, 128], -19.6, 19.6);
    }
  }, [axle[0] + 128 * Math.sin(slope * R), axle[1] - 128 * Math.cos(slope * R), 0]);
  P.step(6);
  const e = on(L, 0), D = [e[0], e[1] + 15];
  P('spool', [...D, 0], [60, 60, 0], { hang: 1, a: -s / 15 / R }); P('tee', [...D, 25.3], [0, 0, 60], { o: 'y', a: -90 }); P('nut', [...D, 35.3], [0, 0, 90]);
  return { parts: P.out, rope: { pts: [A.concat(0), on(cx - 32, 0), on(cx + 32, 0), e], s: 6 } };
}

/* ---------- Mars rover: front towards +x, table at y = 0 ----------
   Each side has a stiff leg triangle on the long rod and a swinging beam at its back. solveSide finds the pose in which all three wheels touch the ground. */
const LEGS = 75.5225;                                                                 /* angle between front and rear leg: the 32-64-64 triangle at the top */
const drop = (r, a) => r * Math.sin(a * R);
const FRONT = (() => { let lo = 30, hi = 60; for (let i = 0; i < 50; i++) { const a = (lo + hi) / 2; if (drop(128, a) + 30 > drop(96, 180 - LEGS - a) + 30.35) hi = a; else lo = a; } return lo; })();
const hop = (x, r, h) => Math.abs(x) >= Math.sqrt(r * r - (r - h) ** 2) ? 0 : Math.sqrt(r * r - x * x) - (r - h);   /* a wheel of radius r rolls over a stone of height h at place 0 */
function solveSide(s, stone, h) {
  let b = 0, g = 0, y = 0;                                                            /* b: legs turned, g: beam turned, y: height of the rod */
  for (let i = 0; i < 30; i++) {
    const F = at([0, 0], 128, b - FRONT), B = at([0, 0], 96, b - FRONT - LEGS), c = 64 * Math.cos(g * R);
    const yF = 30 + hop(F[0] + s - stone, 30, h), yM = 30.7 + hop(B[0] + c + s - stone, 30.7, h), yK = 30 + hop(B[0] - c + s - stone, 30, h), D = yF - (yM + yK) / 2;
    g = Math.asin((yM - yK) / 128) / R;
    for (let j = 0; j < 5; j++) b -= (drop(128, b - FRONT) - drop(96, b - FRONT - LEGS) - D) / ((128 * Math.cos((b - FRONT) * R) - 96 * Math.cos((b - FRONT - LEGS) * R)) * R);
    y = yF - drop(128, b - FRONT);
  }
  return { b, g, y };
}
function rover(t) {
  const way = 754, s = way * t, near = solveSide(s, 470, 26), far = solveSide(s, 137, 26);                    /* four turns of the big wheels. First a stone under the far wheels, then one under the near wheels. Halfway the near front wheel is on top of it */
  const P = list(), y0 = (near.y + far.y) / 2, M = [0, y0], roll = Math.asin((near.y - far.y) / 113) / R, big = -1440 * t, mid = -1440 * t;
  P.turn([0, y0, 0], 'x', -roll, () => {
    P.step(1);
    for (const q of [1, -1]) P('b3', [-32, y0, 16 * q], [0, 0, 0]);
    for (const q of [1, -1]) for (const x of [-32, 32]) P('pin', [x, y0 + 15.7, 16 * q], [0, 40, 0], { o: 'y' });
    P('panelP', [0, y0 + 23.9, 0], [0, 70, 0], { o: 'y' });
    P.step(2);
    const S = [32, y0], J1 = at(S, 32, 32), J2 = at(J1, 32, -8), J3 = at(J2, 32, -58);
    P('nut', [...S, 8.6], [50, 0, 0], { o: '-z' }); P('link2', [...S, 25.6], [0, 0, 40], { a: 32 }); P('boltM', [...S, 27.8], [0, 0, 70], { o: '-z' });
    P('link2', [...J1, 20], [0, 0, -40], { a: -8 }); P('pin', [...J1, 22.8], [0, 0, 60]);
    P('link2', [...J2, 25.6], [0, 0, 60], { a: -58 }); P('pin', [...J2, 22.8], [0, 0, -40]);
    P('hook', [...J3, 14.6], [0, 0, -40]); P('pin', [...J3, 22.8], [0, 0, 60]);
    P.step(3);
    P('rodL', [...M, 0], [0, 0, 150]);
    for (const q of [1, -1]) for (const z of [25.7, 30.2]) P('ring', [...M, z * q], [0, 0, (z > 30 ? 80 : 60) * q]);
    for (const q of [1, -1]) {
      const W = q > 0 ? near : far, a = W.b - FRONT, o = q > 0 ? 'z' : '-z', back = q > 0 ? '-z' : 'z';
      const f3 = at(M, 64, a), r2 = at(M, 32, a - LEGS), F = at(M, 128, a), B = at(M, 96, a - LEGS), K = at(B, -64, W.g), N = at(B, 64, W.g);
      P.step(4);
      P('link3', [...r2, 29 * q], [0, 0, 40 * q], { a: ang(r2, f3) }); P('pin', [...r2, 31.8 * q], [0, 0, 60 * q]); P('w4', [...M, 34.9 * q], [0, 0, 80 * q], { a: a - LEGS });
      P('ring', [...f3, 33.5 * q], [0, 0, 70 * q]); P('pin', [...f3, 36.4 * q], [0, 0, 90 * q]); P('w5', [...M, 39.8 * q], [0, 0, 110 * q], { a });
      P('nut', [...M, 42.3 * q], [0, 0, 130 * q], { o });
      P.step(5);
      P('w5', [...K, 39.8 * q], [0, 0, 60 * q], { a: W.g });
      P('boltS', [...B, 32.5 * q], [0, 0, -30 * q], { o }); P('nut', [...B, 42.3 * q], [0, 0, 80 * q], { o });
      P.step(6);
      P('boltM', [...N, 37.4 * q], [0, 0, -45 * q], { o }); P('ring', [...N, 44.5 * q], [0, 0, 50 * q]);
      for (const z of [51.3, 60.3]) { P('disc', [...N, z * q], [0, 0, (z > 55 ? 100 : 70) * q], { a: mid }); P('tyre', [...N, z * q], [0, 0, (z > 55 ? 100 : 70) * q], { a: mid }); }
      P('nut', [...N, 64.8 * q], [0, 0, 120 * q], { o });
      P.step(7);
      for (const h of [F, K]) P('wheelL', [...h, 55.5 * q], [0, 0, 90 * q], { o: back, a: big });
    }
    P.step(8);
    const x = 32, d = y0 + 31.4;                                                        /* d: top of the panel. Mast: pins and tubes in turn */
    P('pin', [x, d + .6, 0], [0, 40, 0], { o: 'y' }); P('tube', [x, d + 16.5, 0], [0, 60, 0], { o: 'y' });
    P('pin', [x, d + 32.4, 0], [0, 70, 0], { o: 'y' }); P('tube', [x, d + 48.3, 0], [0, 80, 0], { o: 'y' });
    P('pin', [x, d + 64.2, 0], [0, 90, 0], { o: 'y' }); P('round', [x, d + 80, 0], [0, 110, 0]);
    P('pin', [x + 16, d + 80, 0], [50, 0, 0], { o: 'x' }); P('pink', [x + 23.8, d + 80, 0], [80, 0, 0], { o: '-x' });
    for (const q of [1, -1]) { P('pin', [x, d + 80, 16 * q], [0, 0, 50 * q]); P('ring', [x, d + 80, 18.8 * q], [0, 0, 70 * q]); }
    P('bendy', [-32, d, 0], [0, 70, 0], { o: 'y', bend: -40, bare: 1 });
  });
  return { parts: P.out };
}

/* ---------- Swing bridge: turning point at the origin, table at y = 0, road along x when closed ----------
   Heights: fixed gears 0 to 14 and 20 to 34, turning gear and drive gear 35 to 49 (the drive gear stands on a slim block, clear of the fixed one), beams from 50 up. */
function swingBridge(t) {
  const P = list(), turn = lerp(0, 90, t), C = Math.SQRT1_2 * 96, D = [C, C], y = 65;   /* D: x and z of the drive gear, 96 mm from the turning point. y: height of the holes in the beams */
  const top = meet([-96, y], 128, [96, y], 128, 1), rise = ang([-96, y], top), H = 50;   /* H: turns a large gear until its holes lie on the axes */
  P.step(1);
  P.turn([0, 0, 0], 'y', -45, () => {
    P('gearL', [0, 7, 0], [0, 0, 0], { o: 'y', w: H });
    for (const x of [-32, 32]) P('pin', [x, 14.6, 0], [0, 40, 0], { o: 'y' });
    P('w6', [-32, 17.7, 0], [0, 60, 0], { o: 'y' });
    P('gearS', [128, 7, 0], [0, -40, 0], { o: 'y' }); P('pin', [128, 14.6, 0], [0, 90, 0], { o: 'y' });
    P.step(2);
    P('gearL', [0, 27.1, 0], [0, 70, 0], { o: '-y', w: H }); P('pin', [0, 29.8, 0], [0, 90, 0], { o: 'y' }); P('ring', [0, 32.7, 0], [0, 100, 0], { o: 'y' });
  });
  const deck = fn => P.turn([0, 0, 0], 'y', turn, fn), drive = fn => P.turn([D[0], 0, D[1]], 'y', DRIVE - turn, fn);      /* what turns with the road, and what turns with the handle */
  P.step(3);
  deck(() => P('gearL', [0, 41.9, 0], [0, 60, 0], { o: '-y', w: H }));
  P.turn([0, 0, 0], 'y', -45, () => { P('b3', [96, 27.5, 32], [0, 50, 0], { o: 'yz', w: 180 }); P('boltL', [96, 15.2, 0], [0, -60, 0], { o: 'y' }); });
  drive(() => { P('gearL', [D[0], 41.9, D[1]], [0, 120, 0], { o: '-y', w: H }); P('nut', [D[0], 44, D[1]], [0, 90, 0], { o: 'y' }); });
  deck(() => {
    P.step(4);
    for (const z of [16, -16]) { P('pin', [0, 44.6, z], [0, 50, 0], { o: 'y' }); P('ring', [0, 47.4, z], [0, 70, 0], { o: 'y' }); }
    P('b2t', [0, y, 16], [0, 90, 0], { o: 'x' });
    P.step(5);
    for (const x of [-128, 128]) P('b2s', [x, y, 16], [Math.sign(x) * 70, 0, 0], { o: 'x' });
    for (const q of [1, -1]) { for (const x of [-128, 0, 128]) P('pin', [x, y, 32 * q], [0, 0, 50 * q]); P('w9', [-128, y, 35.2 * q], [0, 0, 18 * q]); }
    P.step(6);
    for (const x of [-128, 0, 128]) for (const z of [16, -16]) P('pin', [x, y + 15.8, z], [0, 40, 0], { o: 'y' });
    for (const x of [-96, 0, 96]) P('panelP', [x, y + 23.9, 0], [0, 90, 0], { o: 'y' });
    for (const x of [-64, 32]) { P('link2', [x, y + 12.9, 0], [0, 90, 0], { o: 'y' }); for (const i of [0, 32]) P('pin', [x + i, y + 15.8, 0], [0, 90, 0], { o: 'y' }); }
    P.step(7);
    for (const q of [1, -1]) {
      P('pin', [-96, y, 38.2 * q], [0, 0, 50 * q]); P('w5', [-96, y, 41.3 * q], [0, 0, 80 * q], { a: rise });
      P('ring', [96, y, 39.9 * q], [0, 0, 60 * q]); P('pin', [96, y, 42.7 * q], [0, 0, 90 * q]); P('w5', [96, y, 45.8 * q], [0, 0, 110 * q], { a: 180 - rise });
    }
    P.step(8);
    for (const q of [1, -1]) { P('tube', [...top, 15.3 * q], [0, 60, 0]); for (const z of [32.9, 37.4]) P('ring', [...top, z * q], [0, 60, 0]); }
    P.rod('rodL', top, -49.3, 49.3);
  });
  drive(() => { P('pin', [D[0] + 32, 44.6, D[1]], [0, 50, 0], { o: 'y' }); P('tube', [D[0] + 32, 60.6, D[1]], [0, 70, 0], { o: 'y' }); });
  return { parts: P.out };
}
const DRIVE = 10;                                                                 /* turns the drive gear until its teeth fit */

return [
  {
    id: 'submarine', name: 'Submarine', level: 'easy', kind: 'cool', make: submarine, view: [32, 16], rest: 0, move: 'Turn', loop: 1, sec: 5, tools: 'Hammer',
    blurb: 'A chunky wooden submarine with blue portholes, a periscope that looks around and a tail that spins.',
    steps: [
      ['Hull and nose', 'Push a pin into one end of the thick 2-hole block. Press the flat side of the round-top block onto it. That is the nose.'],
      ['Tower', 'Push a pin into the top of the hull, in the hole furthest from the nose. Press the cube onto it.'],
      ['Portholes', 'Push two blue pins through the side of the hull. Slide an orange ring onto each end that comes out on the other side.'],
      ['Tail', 'Push a pin into the back of the hull. Press the long end of a yellow T-tube onto it. It turns like a propeller.'],
      ['Periscope', 'Push a pin into the top of the tower and add a red tube, a second pin and a black elbow. Turn the elbow to look around.']
    ]
  },
  {
    id: 'forklift', name: 'Forklift phone stand', level: 'medium', kind: 'stands', make: forklift, view: [48, 16], rest: 0, move: 'Drive', loop: 1, sec: 3, tools: 'Spanner, pliers',
    blurb: 'This forklift holds your phone or tablet at a good angle while you follow the steps and build.',
    steps: [
      ['Chassis and mast', 'Lay the wooden panel flat. Hold a red strip against each long side and push a small wheel through its end hole into the front hole of the panel.'],
      ['Side strips', 'Push two pins into the other holes of each side and press a 3-hole wooden strip onto them, so that it sticks out at the back. The truck stands on these two ends, so it only rolls when you lift the back a little.'],
      ['Tilt the mast', 'Push a pin through hole 3 of each red strip. Join it to the front pin of the side strip with a black 3-hole link: the mast now leans back. For a flatter screen, use the next pin back.'],
      ['Cab', 'Pin another 3-hole wooden strip to the back end of each side strip. Join its top to the pin in the red strip with a black 3-hole link. Push a small wheel into the top of the panel as the seat.'],
      ['Top bar', 'Hold two red tubes between the tops of the red strips. Push a medium threaded rod through everything and tighten a nut on each end.'],
      ['Forks and load', 'Push two pins into the front edge and slide an orange ring and a red tube onto each. Stand your phone on the wood, against the mast. The rings stop it from sliding off.']
    ]
  },
  {
    id: 'cablecar', name: 'Cable car', level: 'medium', kind: 'unique', make: cableCar, view: [28, 12], rest: .5, move: 'Glide', loop: 0, sec: 2.5, hold: true, tools: 'Screwdriver, spanner, pliers',
    blurb: 'Lift one end of the string and this cabin glides on two pulleys to the other end.',
    steps: [
      ['Front wall', 'Lay a white panel flat and push a pin into each corner hole. Press two red strips onto the pins, using their first two holes.'],
      ['Floor', 'Press the long narrow side of a slim 3-hole block onto the two lower pins. It lies flat, like a floor.'],
      ['Back wall', 'Push two pins into the lower corner holes of a second white panel. Put a red strip on each and press them into the back of the floor.'],
      ['Roof boards', 'Pin a 3-hole wooden strip across the red strips at hole 4, one at the front and one at the back.'],
      ['Pulleys', 'Push a long bolt through the top hole of a back strip. Slide on a white disc, an orange ring, a white disc and another orange ring, then push it through the front strip and add a nut. Do the same for the second pulley and leave both loose enough to turn.'],
      ['String', 'Slide the short bar of a yellow T-tube over the shaft of the string spool and lock it with a nut. Lead the string under both pulleys and tie its end to a door handle. Hold the stem of the T-tube: lift it and the car glides away, lower it and it comes back.']
    ]
  },
  {
    id: 'rover', name: 'Mars rover', level: 'hard', kind: 'drives', make: rover, view: [35, 15], rest: 0, move: 'Drive', loop: 1, sec: 11, tools: 'Screwdriver, spanner, pliers',
    blurb: 'A rover on six wheels whose swinging legs climb over a book and keep every wheel on the ground.',
    steps: [
      ['Body', 'Stand two slim 3-hole blocks side by side, a finger apart. Push a pin into the outer holes on top and press a white panel onto them.'],
      ['Robot arm', 'Bolt a black 2-hole link to the front hole of one block with a medium bolt. The nut goes between the blocks. Pin two more links and the yellow hook to it, one after the other.'],
      ['Main rod', 'Push a long threaded rod through the middle holes of both blocks. On each side slide on two orange rings.'],
      ['Legs', 'On each side, pin a black 3-hole link to hole 2 of a 4-hole strip and to hole 3 of a 5-hole strip, with an orange ring behind the longer one. Slide the first holes of both strips onto the rod, link on the inside, and add a nut. Tighten it until the body stays level but the legs still swing.'],
      ['Beams', 'Bolt the middle of a 5-hole strip to the end of each rear leg with a short bolt, nut on the outside. The beam must swing freely.'],
      ['Middle wheels', 'Fit black rings around four white discs. At the front end of each beam put a medium bolt with an orange ring, two of these wheels and a nut. Leave them loose enough to turn.'],
      ['Big wheels', 'Snap a large wheel into the end of each front leg and into the back end of each beam.'],
      ['Camera and aerial', 'Pin two red tubes on top of each other at the front of the white panel, with the round-top block on top. Pin a pink lamp to its front as the lens, open side first, and an orange ring to each side. Plug a bendy connector into the back of the panel.']
    ]
  },
  {
    id: 'swingbridge', name: 'Swing bridge', level: 'hard', kind: 'moves', make: swingBridge, view: [30, 22], rest: 0, move: 'Swing', loop: 0, sec: 4, tools: 'Screwdriver, spanner, pliers',
    blurb: 'Turn the red handle and the whole road swings aside to let the ships pass.',
    steps: [
      ['Foot of the pier', 'Lay a large gear on the table, flat side up, and push a pin into two opposite outer holes. Press a 6-hole strip onto them with holes 1 and 3. Pin a small gear under the far end.'],
      ['Pier', 'Press a second large gear onto the same two pins, flat side down. Push a pin into its middle hole and slide an orange ring onto it: the bridge turns on this one.'],
      ['Two gears', 'Lay a third large gear on that pin, flat side down. Push a long bolt up through hole 5 of the strip and the middle hole of a slim 3-hole block. Slide on a fourth large gear, also flat side down, teeth in teeth. Add a nut, but let the gear turn freely.'],
      ['Middle block', 'Push two pins into opposite inner holes of the third gear and slide an orange ring onto each. Press the thick 2-hole block onto them.'],
      ['Beams', 'Push a pin into both ends of the thick block and of two slim 2-hole blocks. Press a 9-hole strip onto each side: the thick block at the middle hole, the slim blocks on edge at the end holes.'],
      ['Road', 'Lay three white panels in a row, upside down, and join them with two black 2-hole links. Push two pins into the top of each block, turn the road over and press it on.'],
      ['Triangles', 'Pin a 5-hole strip to hole 2 and to hole 8 of each beam, so that their tops cross. Put an orange ring behind the strip at hole 8.'],
      ['Top bar and handle', 'Hold two red tubes with two orange rings at each end between the tops, push a long threaded rod through and tighten a nut on each side. Pin a red tube to an outer hole of the free gear as the handle. Lay some books at each end as the river banks.']
    ]
  }
];
  })());

  /* ===== extra ===== */
  add((() => {
/* Shop scale: two pairs of red strips and the two holes of each bucket make a parallelogram, so the pans never tilt.
   The lower pan touches the table before the scale could tip over. */
const { list, lerp, sin, cos } = LIB;

function scale(t) {
  const P = list(), g = lerp(-12, 12, t), low = [0, 24], top = [0, 56], end = (c, q) => [c[0] + 64 * q * cos(g), c[1] + 64 * q * sin(g)], ZU = 10, ZL = KIT.BUCKET.pair[1] + 2.6;
  P.step(1);
  P('panelP', [0, 0, 0], [0, 0, 0], { o: 'yz' });
  for (const x of [-16, 16]) P('pin', [x, 8, 0], [0, 40, 0], { o: 'y' });
  P('panelW', [0, 56, 0], [0, 80, 0], { a: 90 });
  P.step(2);
  for (const q of [1, -1]) { const e = end(top, -1); P('red5', [e[0], e[1], ZU * q], [0, 0, 70 * q], { a: g }); }                    /* upper beams, right next to the wooden panel */
  P('blue', [...top, 12.3], [0, 0, 100], { o: '-z' });
  for (const q of [1, -1]) { P('ring', [...low, 10 * q], [0, 0, 50 * q]); const e = end(low, -1); P('red5', [e[0], e[1], ZL * q], [0, 0, 70 * q], { a: g }); }   /* lower beams, outside the outer plates of the buckets */
  P.rod('rodS', low, -ZL - 2.3, ZL + 2.3);
  P.step(3);
  const pan = q => { const e = end(low, q); return (x, y, z) => [e[0] + q * x, e[1] + y, z]; };
  for (const q of [1, -1]) {
    const a = pan(q); P('bucket', a(0, 0, 0), [80 * q, 0, 0], q > 0 ? {} : { o: '-z', a: 180 });
    P('blue', a(0, 32, 12.3), [0, 0, 90], { o: '-z' }); P.rod('rodS', a(0, 0, 0), -ZL - 2.3, ZL + 2.3);
  }
  P.step(4);
  P('wheelS', [0, 88, 15.8], [0, 0, 60], { o: '-z' });
  P('cube', pan(-1)(58, -.2, 0), [0, 70, 0], { hang: 1 });
  for (const [x, z] of [[50, -31], [50, -13], [50, 13], [50, 31]]) P('nut', pan(1)(x, -16, z), [0, 80, 0], { o: 'y', hang: 1 });
  return { parts: P.out };
}

return [{
  id: 'scale', name: 'Shop scale', level: 'medium', kind: 'moves', make: scale, view: [24, 34], rest: .2, move: 'Weigh', loop: 0, sec: 2.2, tools: 'Hammer, spanner',
  blurb: 'A scale for playing shop. The yellow pans go up and down but always stay level.',
  steps: [
    ['Stand', 'Lay a white panel flat. Push two pins into its middle row, in the first and the last hole. Press the wooden panel upright onto them, on its short edge.'],
    ['Beams', 'Hold a red strip against the front and the back of the wooden panel and push a blue pin through both middle holes and the centre hole of the panel. Push a short threaded rod through the hole below it. On each side, slide on an orange ring and the middle hole of another red strip and add a nut. Both pairs must swing easily.'],
    ['Pans', 'Hold a bucket between the ends of the beams, open side pointing out. Push a blue pin through the ends of the two upper strips and the plate near the middle of the bucket. Push a short rod through the ends of the two lower strips and both outer plates and add two nuts. Fix the second bucket to the other side in the same way.'],
    ['Dial and weights', 'Snap a small wheel into the top hole in the middle as the dial. Put the cube into one pan and add nuts to the other until the scale is level. How many nuts does the cube weigh?']
  ]
}];
  })());

  /* ===== drive ===== */
  add((() => {
const { list, at, ang, dist, meet, mesh, lerp, ease, cos, sin, R } = LIB;
const BOX = KIT;

/* ---------- Skateboard: easy. Front towards +x, table at y = 0. Each truck hangs on one pin, so it can be twisted to steer. ---------- */
function skateboard(t) {
  const P = list(), roll = -t * 720, carve = 18 * sin(360 * t), yc = 17.6, top = yc + 16;
  const truck = (x, kind, th, s1, s2) => {
    P.turn([x, 0, 0], 'y', th, () => {
      P.step(s1);
      P(kind, [x, yc, 0], [0, -70, 0], kind === 'round' ? { a: 180 } : {});
      P.step(s2);
      for (const q of [1, -1]) P('wheelS', [x, yc, 23.5 * q], [0, 0, 80 * q], { o: q > 0 ? '-z' : 'z', a: roll * q });
    });
  };
  P.step(1);
  P('w7', [0, top + 7.5, 0], [0, 0, 0], { o: 'y' });
  for (const x of [32, 160]) { P('pin', [x, top, 0], [0, -50, 0], { o: 'y' }); P('ring', [x, top + 2.5, 0], [0, -30, 0], { o: 'y' }); }
  truck(160, 'cube', carve, 2, 3);
  truck(32, 'round', -carve, 2, 3);
  return { parts: P.out };
}

/* ---------- Rock crawler: easy. Front towards +x. The front axle hangs on one pin and see-saws. An unseen stone of 16 mm lies in the way of the near wheels, a second one in the way of the far wheels. ---------- */
const hop = (x, r, h) => Math.abs(x) >= Math.sqrt(r * r - (r - h) ** 2) ? 0 : Math.sqrt(r * r - x * x) - (r - h);
function crawler(t) {
  const P = list(), s = 400 * t, r = 30, h = 16, roll = -s / r / R;
  const up = (x, far) => hop(s + x - (far ? 320 : 120), r, h);                       /* how far a wheel at x is lifted */
  const rn = up(-40, 0), rf = up(-40, 1), fn = up(40, 0), ff = up(40, 1);
  const lean = Math.asin((rn - rf) / 130) / R, pitch = Math.asin(((fn + ff) - (rn + rf)) / 2 / 80) / R, rock = Math.asin((fn - ff) / 130) / R - lean;
  P.turn([-40, 0, 0], 'z', pitch, () => P.turn([-40, 0, 0], 'x', -lean, () => {
    P.step(1);
    P('panelW', [0, 0, 0], [0, 0, 0], { o: 'yz' });
    for (const q of [1, -1]) P('pin', [-32, 0, 32 * q], [-40, 0, 0], { o: 'x' });
    P('b3', [-40, 0, 32], [-70, 0, 0], { o: 'x' });
    P.step(2);
    P('pin', [32, 0, 0], [40, 0, 0], { o: 'x' });
    P.turn([40, 0, 0], 'x', -rock, () => {
      P('b3', [40, 0, 32], [70, 0, 0], { o: 'x' });
      P.step(3);
      for (const q of [1, -1]) { P('ring', [40, 0, 50.5 * q], [0, 0, 50 * q]); P('wheelL', [40, 0, 65 * q], [0, 0, 80 * q], { o: q > 0 ? '-z' : 'z', a: roll * q }); }
    });
    for (const q of [1, -1]) { P('ring', [-40, 0, 50.5 * q], [0, 0, 50 * q]); P('wheelL', [-40, 0, 65 * q], [0, 0, 80 * q], { o: q > 0 ? '-z' : 'z', a: roll * q }); }
    P.step(4);
    P('bendy', [0, 8, -32], [0, 70, 0], { o: 'yz', bend: [64, 0, 180] });
  }), [0, r + (rn + rf) / 2, 0]);
  return { parts: P.out };
}


/* ---------- Hopping rabbit: medium. Front towards +x, table at y = 0.
   The two large gears are pinned to a thick block and roll as one roller. The body hangs on a pin in an outer hole of each gear,
   so its back end goes up and down once per turn of the gears. ---------- */
const RC = 32, LEN = 192;
function rabbit(t) {
  const P = list(), s = 2 * Math.PI * 51 * t, g = -360 * t, G = [s, 51], C = at(G, RC, g + 135);
  const F = [C[0] + Math.sqrt(LEN * LEN - (C[1] - 17.6) ** 2), 17.6], slope = ang(C, F), paw = -1080 * t;
  P.step(1);
  P.turn([...G, 0], 'z', g, () => {
    P('b2t', [G[0] - 11.3137, G[1] - 11.3137, 0], [0, 0, 0], { a: 45 });
    for (const q of [1, -1]) {
      for (const k of [1, -1]) P('pin', [G[0] + 11.3137 * k, G[1] + 11.3137 * k, 15.6 * q], [0, 0, 40 * q]);
      P('gearL', [...G, 23.2 * q], [0, 0, 70 * q], { a: -5 * q, o: q > 0 ? '-z' : 'z' });      /* flat side to the block */
    }
    P.step(2);
    for (const q of [1, -1]) { const h = [G[0] + RC * cos(135), G[1] + RC * sin(135)]; P('pin', [...h, 25.9 * q], [0, 0, 40 * q]); P('ring', [...h, 28.7 * q], [0, 0, 60 * q]); }
  });
  P.turn([...C, 0], 'z', slope, () => {
    const X = C[0], Y = C[1];
    P.step(3);
    P('panelW', [X + 160, Y, 0], [0, 0, 0], { o: 'y' });
    for (const q of [1, -1]) for (const x of [128, 160]) P('pin', [X + x, Y, 31.9 * q], [0, 0, 40 * q]);
    P.step(4);
    for (const q of [1, -1]) P('w7', [X, Y, 34.2 * q], [0, 0, 70 * q]);
    for (const q of [1, -1]) P('wheelS', [X + 192, Y, 45 * q], [0, 0, 90 * q], { o: q > 0 ? '-z' : 'z', a: (paw - slope) * q });
    P.step(5);
    const H = Y + 24.4;
    P('pin', [X + 192, Y + 8.2, 0], [0, 40, 0], { o: 'y' }); P('cube', [X + 192, H, 0], [0, 70, 0]);
    P('pin', [X + 208.2, H, 0], [40, 0, 0], { o: 'x' }); P('pink', [X + 216, H, 0], [70, 0, 0], { o: '-x' });
    for (const q of [1, -1]) { P('pin', [X + 192, H, 15.8 * q], [0, 0, 40 * q]); P('ring', [X + 192, H, 18.7 * q], [0, 14, 50 * q]); }
    P.step(6);
    P('pin', [X + 192, H + 15.8, 0], [0, 40, 0], { o: 'y' }); P('tee', [X + 192, H + 47.7, 0], [0, 70, 0], { o: 'xy', a: 180 });
    for (const q of [1, -1]) { P('pin', [X + 192, H + 47.7, 10.6 * q], [0, 0, 40 * q]); P('w3', [X + 192, H + 47.7, 13.7 * q], [0, 0, 70 * q], { a: q > 0 ? 98 : 116 }); }
  });
  return { parts: P.out };
}

/* ---------- Sail car: medium. Bow towards +x, table at y = 0. Blow into the sail from behind. ---------- */
function sailcar(t) {
  const P = list(), roll = -t * 1080, y = 17.6;
  P.step(1);
  P('b2t', [96, y, 0], [0, 0, 0], { a: 90 });
  P('pin', [112, y, 0], [30, 0, 0], { o: 'x' }); P('cube', [128, y, 0], [60, 0, 0]);
  P('pin', [144, y, 0], [80, 0, 0], { o: 'x' }); P('round', [160, y, 0], [110, 0, 0], { a: -90 });
  P.step(2);
  P('b2s', [0, y, 0], [0, 0, 0], { o: 'y' });
  for (const q of [1, -1]) for (const x of [32, 96, 128]) P('pin', [x, y, 16 * q], [0, 0, 40 * q]);
  for (const q of [1, -1]) P('w6', [0, y, 18.5 * q], [0, 0, 70 * q]);
  P.step(3);
  for (const q of [1, -1]) for (const x of [0, 160]) P('wheelS', [x, y, 28.5 * q], [0, 0, 80 * q], { o: q > 0 ? '-z' : 'z', a: roll * q });
  P.step(4);
  for (const h of [y, y + 32]) P('pin', [80, h, 0], [-10, 0, 0], { o: 'x' });
  P('w7', [77.5, y, 0], [-26, 0, 0], { o: 'xy' });
  P.step(5);
  for (const h of [64, 96]) P('pin', [80, y + h, 0], [40, 0, 0], { o: 'x' });
  P('panelP', [88, y + 80, 0], [70, 0, 0], { o: 'x' });                                /* lower sail: wide */
  P.step(6);
  for (const h of [128, 160, 192]) P('pin', [80, y + h, 0], [40, 0, 0], { o: 'x' });
  P('panelP', [88, y + 160, 0], [70, 0, 0], { o: 'xy' });                              /* upper sail: tall */
  P.step(7);
  P('pin', [160, y + 16, 0], [0, 40, 0], { o: 'y' }); P('pink', [160, y + 23.8, 0], [0, 70, 0], { o: '-y' });
  P('pin', [0, y + 8, 0], [0, 40, 0], { o: 'y' }); P('crank', [0, y + 8, 0], [0, 60, 0], { o: 'y', a: 0, w: 8 * sin(720 * t) }); P('ring', [0, y + 15, 0], [0, 80, 0], { o: 'y' });
  return { parts: P.out };
}


/* ---------- Go-kart: hard. Front towards +x, table at y = 0.
   Each front wheel sits on a slim block that swings on one pin under the cross strip. A red strip ties the two blocks together,
   and a blue pin joins it to the large gear on the steering column: wheel, gear, tie strip and both wheels turn as one. ---------- */
function kart(t) {
  const P = list(), th = 26 * sin(360 * t), roll = -t * 1080, A = 17.6, B = 33.3, L = BOX.PARTS.axle.L, top = 6 + L, D = BOX.PARTS.disc.t, G = 51.9;   /* A: wheel axles, B: pins on top of the blocks, G: underside of the gear. The rod stands 6 mm above the table */
  P.step(1);
  P('panelW', [-40, A, 0], [0, 0, 0], { o: 'yz' });
  for (const q of [1, -1]) { P('pin', [-8, A, 32 * q], [40, 0, 0], { o: 'x' }); P('pin', [-72, A, 32 * q], [-40, 0, 0], { o: 'x' }); }
  P('b3', [0, A, 32], [70, 0, 0], { o: 'x' }); P('b3', [-80, A, 32], [-70, 0, 0], { o: 'x' });
  P('pin', [-56, 25.9, 0], [0, 40, 0], { o: 'y' }); P('curved', [-56, 41.7, 0], [0, 70, 0], { o: '-z', a: 180 });      /* the seat, high side to the rear */
  P.step(2);
  for (const q of [1, -1]) P('pin', [0, B, 32 * q], [0, 40, 0], { o: 'y' });
  P('red5', [0, B + 2.8, -64], [0, 70, 0], { o: 'yz' });
  P.step(3);
  for (const q of [1, -1]) {
    P('pin', [0, B, 64 * q], [0, -30, 0], { o: 'y' });
    P.turn([0, 0, 64 * q], 'y', th, () => {
      P('b2s', [0, A, 64 * q], [0, -60, 0]);
      P('pin', [32, B, 64 * q], [0, 40, 0], { o: 'y' });
    });
  }
  P.step(4);
  P('red5', [32 * cos(th), B + 2.8, -64 - 32 * sin(th)], [0, 70, 0], { o: 'yz' });
  P.turn([0, 0, 0], 'y', th, () => {
    P('blue', [32, B + .6, 0], [0, -60, 0], { o: 'y' });
    for (const x of [32, 0]) for (const y of [11.3, 6.8, 2.3]) P('ring', [x, G - y, 0], [0, 60, 0], { o: 'y' });
    P('gearL', [0, G + 7, 0], [0, 90, 0], { o: '-y', w: 50 });
    P.step(5);
    P('axle', [0, 6 + L / 2, 0], [0, 150, 0], { o: 'y' });
    P('pulley', [0, G + 11.2, 0], [0, 100, 0], { o: 'y' });
    P.step(6);
    P('pulley', [0, top - D - 2.1, 0], [0, 60, 0], { o: '-y' });                                  /* pegs point up, into the white disc */
    P('disc', [0, top - D / 2, 0], [0, 80, 0], { o: 'y', w: 45 }); P('tyre', [0, top - D / 2, 0], [0, 100, 0], { o: 'y' });
  });
  P.step(7);
  for (const q of [1, -1]) {
    P.turn([0, 0, 64 * q], 'y', th, () => P('wheelS', [0, A, 79.5 * q], [0, 0, 80 * q], { o: q > 0 ? '-z' : 'z', a: roll * q }));
    P('ring', [-80, A, 50.5 * q], [0, 0, 50 * q]); P('wheelS', [-80, A, 60.5 * q], [0, 0, 80 * q], { o: q > 0 ? '-z' : 'z', a: roll * q });
  }
  P.step(8);
  for (const q of [1, -1]) { P('pin', [-56, 25.9, 32 * q], [0, 40, 0], { o: 'y' }); P('tube', [-56, 41.8, 32 * q], [0, 70, 0], { o: 'y' }); }
  P('bendy', [-56, 57.1, -32], [0, 90, 0], { o: 'yz', bend: [64, 0, 180] });
  P('pin', [-88, A, 0], [-40, 0, 0], { o: 'x' }); P('tube', [-104, A, 0], [-70, 0, 0], { o: 'x' });
  return { parts: P.out };
}

/* ---------- Clockwork car: hard. Front towards +x, table at y = 0. It rolls on its four large gears; three small gears on each side pass the turning on. ---------- */
function clockwork(t) {
  const P = list(), A = 51, g = -360 * t, X = [0, 64, 96, 128, 192], Z = [27, 9, 9, 9, 27], a = [g];
  for (let i = 1; i < 5; i++) a.push(mesh([X[i - 1], A], Z[i - 1], a[i - 1], [X[i], A], Z[i]));
  P.step(1);
  for (const q of [1, -1]) P('b3', [64, A, 16 * q], [0, 0, 0]);
  for (const q of [1, -1]) P('pin', [96, A + 16, 16 * q], [0, 40, 0], { o: 'y' });
  P('link2', [96, A + 19, -16], [0, 70, 0], { o: 'yz' });
  P.step(2);
  for (const q of [1, -1]) for (const x of [64, 128]) { P('pin', [x, A + 16, 16 * q], [0, 40, 0], { o: 'y' }); P('tube', [x, A + 32, 16 * q], [0, 70, 0], { o: 'y' }); P('pin', [x, A + 48, 16 * q], [0, 90, 0], { o: 'y' }); }
  P('panelP', [96, A + 56, 0], [0, 120, 0], { o: 'y' });
  P.step(3);
  for (const q of [1, -1]) P('w7', [0, A, 25.9 * q], [0, 0, 60 * q]);
  P.step(4);                                              /* an orange ring behind every gear keeps its teeth off the strip, and the blue pins of the two sides apart */
  for (const q of [1, -1]) for (const i of [1, 2, 3]) { P('ring', [X[i], A, 30.6 * q], [0, 0, 70 * q]); P('gearS', [X[i], A, 39.6 * q], [0, 0, 80 * q], { a: a[i], o: q > 0 ? '-z' : 'z' }); P('blue', [X[i], A, 42 * q], [0, 0, 110 * q], { o: q > 0 ? '-z' : 'z' }); }
  P.step(5);
  for (const q of [1, -1]) {
    P('pin', [144, A, 16 * q], [25, 0, 0], { o: 'x' }); P('tube', [160, A, 16 * q], [28, 0, 0], { o: 'x' });
    P('pin', [48, A, 16 * q], [-25, 0, 0], { o: 'x' }); P('tube', [32, A, 16 * q], [-28, 0, 0], { o: 'x' });
  }
  P('pin', [96, A + 64, 0], [0, 40, 0], { o: 'y' }); P('tee', [96, A + 98, 0], [0, 70, 0], { o: 'xy', a: 180 });
  for (const i of [0, 4]) {
    P.step(i ? 7 : 6);
    P('axle', [X[i], A, 0], [0, 0, 150], { a: a[i] });
    for (const q of [1, -1]) { P('ring', [X[i], A, 30.6 * q], [0, 0, 50 * q]); P('gearL', [X[i], A, 39.8 * q], [0, 0, 70 * q], { a: a[i], o: q > 0 ? '-z' : 'z' }); P('pulley', [X[i], A, 44 * q], [0, 0, 100 * q], { o: q > 0 ? 'z' : '-z', a: a[i] - 40 * q }); }
  }
  return { parts: P.out };
}

return [
  {
    id: 'skateboard', name: 'Skateboard', level: 'easy', kind: 'drives', make: skateboard, view: [32, 18], rest: 0, move: 'Carve', loop: 1, sec: 4, tools: 'None',
    blurb: 'A skateboard for two fingers. Twist the wheel blocks and it rides a curve.',
    tip: 'Best on a smooth floor or a table.',
    steps: [
      ['Deck', 'Lay a 7-hole strip down. Push a pin into hole 2 and into hole 6 and slide an orange ring over each.'],
      ['Wheel blocks', 'Press the cube onto one pin and the round-top block onto the other, flat side first.'],
      ['Wheels', 'Snap a small wheel into each side of both blocks. Turn the board over and roll.']
    ]
  },
  {
    id: 'crawler', name: 'Rock crawler', level: 'easy', kind: 'drives', rough: 1, make: crawler, view: [35, 18], rest: 0, move: 'Climb', loop: 1, sec: 7, tools: 'None',
    blurb: 'An off-road car on four big wheels. Its front axle rocks, so all four wheels stay down when it drives over a book.',
    steps: [
      ['Body and back axle', 'Lay the wooden panel flat. Push two pins into the outer holes of one long edge and press a slim 3-hole block onto them.'],
      ['Front axle', 'Push one pin into the middle hole of the other long edge. Press the middle hole of the second slim block onto it. This axle can rock.'],
      ['Wheels', 'Slide an orange ring onto the peg of each large wheel. Snap the wheels into the four ends of the blocks.'],
      ['Roll bar', 'Plug a bendy connector into the first and the last hole in the middle row of the panel, as an arch.']
    ]
  },
  {
    id: 'rabbit', name: 'Hopping rabbit', level: 'medium', kind: 'drives', make: rabbit, view: [30, 12], rest: .1, move: 'Hop', loop: 1, sec: 4, tools: 'Hammer',
    blurb: 'Push the rabbit and its back end hops up and down, once for every turn of the yellow gears.',
    tip: 'Best on a smooth floor or a table.',
    steps: [
      ['Roller', 'Pin a large gear to each side of the thick 2-hole block, flat side to the wood. Use two inner holes that lie opposite each other, so that the block sits in the middle of the gear.'],
      ['Hop pins', 'Push a pin into an outer hole of each gear, from the outside, and slide an orange ring onto it. Take the same hole on both sides.'],
      ['Back', 'Push two pins into each long edge of the wooden panel, into the middle hole and one end hole.'],
      ['Sides and front paws', 'Press holes 5 and 6 of a 7-hole strip onto the pins on each side. Snap a small wheel through hole 7 into the panel. Press hole 1 of each strip onto a hop pin.'],
      ['Head', 'Pin the cube on top of the panel, in the middle hole at the front. Pin a pink lamp to its front as the nose, open side first, and an orange ring to each side as the eyes.'],
      ['Ears', 'Push a pin into the top of the head and press a yellow T-tube onto it. Push a pin into each end of the T-tube and hang a 3-hole strip on each. Set the ears upright.']
    ]
  },
  {
    id: 'sailcar', name: 'Sail car', level: 'medium', kind: 'drives', make: sailcar, view: [-35, 12], rest: 0, move: 'Sail', loop: 1, sec: 4, tools: 'Hammer',
    blurb: 'A car with a tall white sail. Blow into the sail from behind, or fan it, and it rolls away.',
    tip: 'Best on a smooth floor or a table.',
    steps: [
      ['Bow', 'Join the thick 2-hole block, the cube and the round-top block in a row with two pins. The thick block stands upright. The round side points forward.'],
      ['Hull', 'Lay a slim 2-hole block flat as the stern. Pin a 6-hole strip to each side: hole 2 to the slim block, hole 4 to the thick block and hole 5 to the cube.'],
      ['Wheels', 'Snap a small wheel through hole 1 and through hole 6 of each strip.'],
      ['Mast', 'Push two pins into the back of the thick block. Press holes 1 and 2 of a 7-hole strip onto them, so that it stands upright between the side strips.'],
      ['Lower sail', 'Push a pin into holes 3 and 4 of the mast from the front. Press a white panel onto them, lying on its long side.'],
      ['Upper sail', 'Push a pin into holes 5, 6 and 7. Press the second white panel onto them, standing upright.'],
      ['Bow light and tiller', 'Pin a pink lamp on top of the bow, open side down. Push a pin into the stern block from above and drop a crank and an orange ring over it.']
    ]
  },
  {
    id: 'gokart', name: 'Go-kart', level: 'hard', kind: 'drives', make: kart, view: [40, 22], rest: .07, move: 'Steer', loop: 1, sec: 4, tools: 'Hammer',
    blurb: 'Turn the steering wheel and both front wheels turn with it, joined by a red tie rod like on a real kart.',
    tip: 'Best on a smooth floor or a table.',
    steps: [
      ['Floor and seat', 'Lay the wooden panel flat. Push two pins into the outer holes of each long edge and press a slim 3-hole block onto each pair. Pin the curved block to the panel, in the middle of the row next to one slim block, high side towards that block. It is the seat, and that end is the rear.'],
      ['Front axle', 'Push a pin into the two outer holes on top of the front block. Press holes 2 and 4 of a red strip onto them.'],
      ['Wheel blocks', 'Push a pin into both holes on top of each slim 2-hole block. Press the back pin of each block into an end hole of the red strip from below. The blocks point forward and can swing.'],
      ['Tie rod and gear', 'Press the end holes of a second red strip onto the front pins of the two blocks. Stack three orange rings on the middle hole of each red strip. Rest the large gear on both stacks, flat side down. Push a blue pin up through the tie rod, its rings and an outer hole of the gear, all the way in.'],
      ['Steering column', 'Push a turquoise rod down through the centre of the gear, the orange rings, the red strip and the block. Slide a turquoise disc down the rod and press its two pegs into the gear.'],
      ['Steering wheel', 'Slide the second turquoise disc onto the rod, pegs up, a finger below the top. Fit a black ring around a white disc and press the disc onto the pegs.'],
      ['Wheels', 'Snap a small wheel into the outside of each wheel block, at the back hole. Snap the other two into the ends of the rear block, with an orange ring behind each.'],
      ['Roll bar and exhaust', 'Pin a red tube upright to the panel on each side of the seat and plug a bendy connector into both tubes as an arch. Pin a red tube to the back of the rear block.']
    ]
  },
  {
    id: 'clockwork', name: 'Clockwork car', level: 'hard', kind: 'drives', make: clockwork, view: [28, 14], rest: 0, move: 'Drive', loop: 1, sec: 6, tools: 'Hammer',
    blurb: 'A car that rolls on four large gears. Push it and all ten gears turn.',
    steps: [
      ['Frame', 'Stand the two slim 3-hole blocks side by side, a thumb apart. Join their middle holes on top with two pins and a black 2-hole link.'],
      ['Roof', 'Push a pin into the four outer holes on top of the blocks. Slide a red tube onto each and push another pin into its top. Press a white panel onto the four pins.'],
      ['Side strips', 'Hold a 7-hole strip against the outside of each block, with holes 3, 4 and 5 over the holes of the block.'],
      ['Small gears', 'Push a blue pin through a small gear, an orange ring, the strip and the block, all the way in. The flat side of the gear points to the strip. Do this at holes 3, 4 and 5 on both sides.'],
      ['Lights and key', 'Pin a red tube to both ends of each block. Pin a yellow T-tube upright to the middle of the roof as the wind-up key.'],
      ['Back wheels', 'Push a turquoise rod through hole 1 of both strips. Slide an orange ring and a large gear onto each end, flat side to the strip, so that its teeth fit the small gear. Press a turquoise disc onto each end, pegs in the gear.'],
      ['Front wheels', 'Do the same at hole 7 with the other rod, two orange rings, two large gears and two turquoise discs.']
    ]
  }
];
  })());
  /* ===== searched: the models people look for most. Race car and robot need only the Starter Set, plane, train and tractor only the Construction Set ===== */
  Object.assign(X, {
    racecar: { field: '#ffe066', ink: '#3d3200', does: 'rolls, front axle rocks over bumps' },
    robot: { field: '#8fe3a1', ink: '#06361a', does: 'waves and turns its head' },
    plane: { field: '#6fd0ff', ink: '#03283d', does: 'rolls on two wheels' },
    train: { field: '#ff8f5a', ink: '#3a1200', does: 'rolls' },
    tractor: { field: '#d9c56a', ink: '#332b05', does: 'rolls and tows' }
  });
  add((() => {
const { list, sin, cos } = LIB;
const RD = KIT.PARTS.disc.r, RT = KIT.PARTS.tyre.r, RS = KIT.PARTS.wheelS.r;

/* ---------- Race car: easy, Starter Set. Front towards +x. Two slim blocks on edge under a 7-hole strip. The rear discs turn on a threaded rod,
   the two front discs on a bolt through a T-tube that hangs on one pin, so the nose can rock. ---------- */
function racecar(t) {
  const P = list(), roll = -t * 720, Y = RD, top = Y + 15.1, sy = top + 1.2 + 2.45, up = sy + 2.45, rock = 0;   /* the front axle can rock on its pin; on a flat floor it stays level */
  P.step(1);
  P('b2s', [0, Y, 0], [0, 0, 0]);
  P('b2s', [96, Y, 0], [70, 0, 0]);
  for (const x of [0, 32, 96, 128]) P('pin', [x, top + .6, 0], [0, 40, 0], { o: 'y' });
  P('w7', [-64, sy, 0], [0, 80, 0], { o: 'y' });
  P.step(2);
  for (const q of [1, -1]) { P('nut', [0, Y, 7.3 * q], [0, 0, 40 * q], { o: q > 0 ? 'z' : '-z' }); P('disc', [0, Y, 20 * q], [0, 0, 60 * q], { a: roll }); }
  P.rod('rodM', [0, Y], -24.5, 24.5);
  P.step(3);
  P('pin', [143.95, Y, 0], [40, 0, 0], { o: 'x' });
  P.turn([175.9, Y, 0], 'x', rock, () => {
    P('tee', [175.9, Y, 0], [70, 0, 0], { o: 'y', w: 180 });
    for (const q of [1, -1]) P('disc', [175.9, Y, 14.5 * q], [0, 0, 60 * q], { a: roll });
    P.bolt('boltL', [175.9, Y], -19, 19);
  });
  P.step(4);
  P('ring', [-64, up + 2.25, 0], [0, 30, 0], { o: 'y' }); P('ring', [-64, up + 6.75, 0], [0, 40, 0], { o: 'y' });
  P('w3', [-64, up + 11.45, -32], [0, 60, 0], { o: 'yz' });
  P('boltM', [-64, up + 13.9, 0], [0, 80, 0], { o: '-y' });
  P('nut', [-64, sy - 2.45, 0], [0, -50, 0], { o: '-y' });
  P.step(5);
  P('pink', [32, up + 7.25, 0], [0, 60, 0], { o: '-y' });
  P('crank', [96, up, 0], [0, 60, 0], { o: 'y', w: 180 });
  P('pink', [128, up + 7.25, 0], [0, 70, 0], { o: '-y' });
  return { parts: P.out };
}

/* ---------- Robot: easy, Starter Set. It sits, looking towards +z. The body is one slim block standing on its end; arms on a long bolt through the upper hole,
   legs on pins in the lower hole, head a T-tube on one pin. ---------- */
function robot(t) {
  const P = list(), H = 15.35, S = H + 32, lift = -Math.asin((RD - H) / 128) * 180 / Math.PI, wave = -32 + 18 * sin(360 * t), look = 25 * sin(360 * t), ax = 17.55, lx = 18.75;
  P.step(1);
  P.turn([0, H, 0], 'x', lift, () => {
    for (const q of [1, -1]) {
      P('w5', [lx * q, H, 0], [0, 0, 0], { o: '-x' });
      P('boltM', [(lx - 2.45) * q, H, 128], [-14 * q, 0, 0], { o: q > 0 ? 'x' : '-x' });
      P('ring', [(lx + 4.7) * q, H, 128], [40 * q, 0, 0], { o: 'x' });
      P('disc', [(lx + 11.45) * q, H, 128], [60 * q, 0, 0], { o: 'x' });
      P('nut', [(lx + 15.95) * q, H, 128], [80 * q, 0, 0], { o: q > 0 ? 'x' : '-x' });
    }
  });
  P.step(2);
  P('b2s', [0, H, 0], [0, 80, 0], { a: 90 });
  for (const q of [1, -1]) P('pin', [15.7 * q, H, 0], [50 * q, 0, 0], { o: 'x' });
  P.step(3);
  const arm = (q, a) => P.turn([0, S, 0], 'x', a, () => P('w3', [ax * q, S, 0], [70 * q, 0, 0], { o: '-x' }));
  arm(1, wave); arm(-1, -18);
  P('boltL', [-(ax + 2.45), S, 0], [-80, 0, 0], { o: 'x' });
  P('nut', [ax + 2.45, S, 0], [70, 0, 0], { o: 'x' });
  P.step(4);
  P('pin', [0, 62.7 + .6, 0], [0, 40, 0], { o: 'y' });
  P.turn([0, 0, 0], 'y', look, () => {
    P('tee', [0, 62.7 + 1.2 + 31.35, 0], [0, 70, 0], { a: -90 });
    for (const q of [1, -1]) { P('pin', [10.6 * q, 95.25, 0], [40 * q, 0, 0], { o: 'x' }); P('pink', [18.45 * q, 95.25, 0], [70 * q, 0, 0], { o: q > 0 ? '-x' : 'x' }); }
  });
  P.step(5);
  P('pin', [0, H, -7.9], [0, 0, -40]);
  P('crank', [0, H, -8.5], [0, 0, -70], { o: '-z', a: 90 });
  return { parts: P.out };
}

/* ---------- Plane: easy, Construction Set. Nose towards +x. A delta: the 9-hole wing and two 7-hole strips make two 96-128-160 triangles with the spine,
   so nothing can twist. It stands on two wheels and the bolt under its tail. ---------- */
function plane(t) {
  /* heights from the pieces' own sizes: block, pin collar, then the four strips on top of each other */
  const K = KIT.PARTS, th = K.w5.t, P = list(), roll = -t * 720, yb = K.wheelS.r, sy = yb + K.b3.d / 2 + 1.2 + th / 2, wy = sy + th, ly = wy + th, ry = ly + th;
  /* the tail rests on the end of the bolt under it: tilt about the wheel axle until that end is on the floor */
  const dy = yb - (ry + th / 2 - K.boltM.L), tilt = (Math.asin(yb / Math.hypot(128, dy)) - Math.atan2(dy, 128)) * 180 / Math.PI;
  P.turn([32, yb, 0], 'z', tilt, () => {
    P.step(1);
    P('b3', [-32, yb, 0], [0, 0, 0], { o: 'y' });
    for (const x of [-32, 0]) P('pin', [x, yb + K.b3.d / 2 + .6, 0], [0, 40, 0], { o: 'y' });
    P('w5', [-96, sy, 0], [0, 70, 0], { o: 'y' });
    P.step(2);
    P('w9', [0, wy, -128], [0, 80, 0], { o: 'yz' });
    P.step(3);
    P.turn([-115.2, 0, -25.6], 'y', -53.13, () => P('w7', [-115.2, ly, -25.6], [0, 60, 0], { o: 'y' }));
    P('boltS', [0, ly + th / 2, 128], [0, 60, 0], { o: '-y' }); P('nut', [0, wy - th / 2, 128], [0, -50, 0], { o: '-y' });
    P.step(4);
    P('ring', [0, wy + th / 2 + 2.25, -128], [0, 40, 0], { o: 'y' });
    P.turn([-115.2, 0, 25.6], 'y', 53.13, () => P('w7', [-115.2, ry, 25.6], [0, 70, 0], { o: 'y' }));
    P('boltM', [0, ry + th / 2, -128], [0, 80, 0], { o: '-y' }); P('nut', [0, wy - th / 2, -128], [0, -50, 0], { o: '-y' });
    P('ring', [-96, sy + th / 2 + 2.25, 0], [0, 0, 40], { o: 'y' });
    P('boltM', [-96, ry + th / 2, 0], [0, 80, 0], { o: '-y' }); P('nut', [-96, sy - th / 2, 0], [0, -50, 0], { o: '-y' });
    P.step(5);
    for (const q of [1, -1]) P('wheelS', [32, yb, 23.25 * q], [0, 0, 70 * q], { o: q > 0 ? '-z' : 'z', a: (roll - tilt) * q });
    P('pin', [48, yb, 0], [40, 0, 0], { o: 'x' });
    P('tube', [63.9, yb, 0], [70, 0, 0], { o: 'x' });
  });
  return { parts: P.out };
}

/* ---------- Train: easy, Construction Set. Front towards +x. The wooden panel is the frame: the wheels snap straight into its long edges. ---------- */
function train(t) {
  const P = list(), roll = -t * 720, Y = RS, top = Y + 7.65, by = top + 1.2 + 15.1, bt = by + 15.1;
  P.step(1);
  P('panelW', [0, Y, 0], [0, 0, 0], { o: 'y' });
  for (const q of [1, -1]) for (const x of [-32, 32]) P('wheelS', [x, Y, 39.4 * q], [0, 0, 70 * q], { o: q > 0 ? '-z' : 'z', a: roll * q });
  P.step(2);
  for (const x of [0, 32]) P('pin', [x, top + .6, 0], [0, 40, 0], { o: 'y' });
  P('b2s', [0, by, 0], [0, 70, 0]);
  P('pin', [47.95, by, 0], [40, 0, 0], { o: 'x' });
  P('disc', [53.05, by, 0], [70, 0, 0], { o: 'x' });
  P.step(3);
  P('pin', [32, bt + .6, 0], [0, 40, 0], { o: 'y' });
  P('tube', [32, bt + 1.2 + 15.3, 0], [0, 70, 0], { o: 'y' });
  P.step(4);
  for (const q of [1, -1]) { P('pin', [-32, top + .6, 16 * q], [0, 40, 0], { o: 'y' }); P('tube', [-32, top + 1.2 + 15.3, 16 * q], [0, 70, 0], { o: 'y' }); P('pin', [-32, top + 32.4, 16 * q], [0, 90, 0], { o: 'y' }); }
  P('pin', [0, bt + .6, 0], [0, 40, 0], { o: 'y' });
  P('panelP', [-32, top + 33.1 + 7.55, 0], [0, 110, 0], { o: 'y' });
  P.step(5);
  for (const q of [1, -1]) { P('pin', [-48.1, Y, 16 * q], [-40, 0, 0], { o: 'x' }); for (const k of [0, 1]) P('ring', [-51 - 4.5 * k, Y, 16 * q], [-60 - 15 * k, 0, 0], { o: 'x' }); }
  return { parts: P.out };
}

/* ---------- Tractor: medium, Construction Set. Front towards +x. One slim block on edge is the frame. Big rear wheels (discs with rings) far apart on a long rod
   with red tubes as sleeves, small front wheels (bare discs) close together, so the frame leans forward by 6 degrees. ---------- */
function tractor(t) {
  const P = list(), roll = -t * 720, Y = RT, rake = -Math.asin((RT - RD) / 64) * 180 / Math.PI, top = Y + 15.1, hy = top + 1.2 + 15.1, ht = hy + 15.1, steer = 25 * sin(360 * t);
  P.turn([0, Y, 0], 'z', rake, () => {
    P.step(1);
    P('b3', [0, Y, 0], [0, 0, 0]);
    for (const x of [32, 64]) P('pin', [x, top + .6, 0], [0, 40, 0], { o: 'y' });
    P('b2s', [32, hy, 0], [0, 70, 0]);
    P.step(2);
    for (const q of [1, -1]) {
      P('tube', [0, Y, 22.7 * q], [0, 0, 50 * q]);
      P('disc', [0, Y, 42.5 * q], [0, 0, 70 * q], { a: roll - rake });
      P('tyre', [0, Y, 42.5 * q], [0, 0, 90 * q], { a: roll - rake });
    }
    P.rod('rodL', [0, Y], -47, 47);
    P.step(3);
    for (const q of [1, -1]) { P('ring', [64, Y, 9.65 * q], [0, 0, 40 * q]); P('disc', [64, Y, 16.4 * q], [0, 0, 60 * q], { a: roll * RT / RD - rake }); }
    P.rod('rodS', [64, Y], -20.9, 20.9);
    P.step(4);
    P('pin', [0, top + .6, 0], [0, 40, 0], { o: 'y' });
    P('hook', [0, top + 1.2 + 7.6, 0], [0, 60, 0], { o: 'y', w: -90 });
    P.step(5);
    P('pin', [64, ht + .6, 0], [0, 40, 0], { o: 'y' });
    P('tube', [64, ht + 1.2 + 15.3, 0], [0, 70, 0], { o: 'y' });
    P('pin', [32, ht + .6, 0], [0, 40, 0], { o: 'y' });
    P('crank', [32, ht + 1.2, 0], [0, 60, 0], { o: 'y', w: 180 + steer });
    P('ring', [32, ht + 1.2 + 4.6 + 2.25, 0], [0, 80, 0], { o: 'y' });
  });
  return { parts: P.out };
}

return [
  {
    id: 'racecar', name: 'Race car', level: 'medium', kind: 'drives', make: racecar, view: [34, 16], rest: 0, move: 'Race', loop: 1, sec: 4, tools: 'Spanner', tip: 'In the Starter Set the lamps are blue and the discs are red.',
    blurb: 'A long, low dragster with a rear wing. Its twin front wheels hang on one pin, so they rock over bumps.',
    steps: [
      ['Frame', 'Stand both slim 2-hole blocks on their narrow edge, one behind the other. Push a pin into each of the four holes on top. Press a 7-hole strip onto the pins, at holes 3 and 4 and at holes 6 and 7. Two holes stick out at the back.'],
      ['Rear wheels', 'Push the threaded rod through the side hole at the very back of the rear block. On each side slide on a nut, then a disc, then a second nut. Leave the nuts a little loose, so that the discs turn.'],
      ['Front wheels', 'Push a pin into the front end of the front block and press the stem of the yellow T-tube onto it. Push a long bolt through a disc, the bar of the T-tube and a second disc, and add a nut.'],
      ['Rear wing', 'Lay two orange rings on hole 1 of the long strip and a 3-hole strip across them. Push a medium bolt down through all of them and add a nut from below.'],
      ['Driver', 'Press a lamp onto the second pin from the back as the helmet and one onto the front pin as the headlight. Lay the crank on the pin between them, handle up and towards the driver.']
    ]
  },
  {
    id: 'robot', name: 'Robot', level: 'easy', kind: 'moves', make: robot, view: [55, 18], rest: .2, move: 'Wave', loop: 1, sec: 3, tools: 'Spanner', tip: 'In the Starter Set the lamps are blue and the discs are red.',
    blurb: 'A sitting robot that waves, turns its head and rolls its big round feet.',
    steps: [
      ['Legs and feet', 'Take the two 5-hole strips as legs. Push a medium bolt through hole 5 of each, slide on an orange ring and a disc and add a nut. The discs are on the outside.'],
      ['Body', 'Stand a slim 2-hole block on its end. Push a pin into each side of its lower hole and press hole 1 of a leg onto each pin. Both legs point forward, feet on the table.'],
      ['Arms', 'Push a long bolt through hole 1 of a 3-hole strip, the upper hole in the side of the body and hole 1 of the second 3-hole strip. Add a nut, just tight enough that the arms stay where you put them.'],
      ['Head', 'Push a pin into the top of the body and press the stem of the yellow T-tube onto it. Push a pin into each end of its bar and press a lamp onto each, open side first.'],
      ['Wind-up key', 'Push a pin into the lower hole on the back of the body. Press the crank onto it, handle to the back.']
    ]
  },
  {
    id: 'plane', name: 'Jet plane', level: 'easy', kind: 'cool', make: plane, view: [38, 34], rest: 0, move: 'Roll', loop: 1, sec: 4, tools: 'Hammer, spanner', tip: 'Best on a smooth floor or a table.',
    blurb: 'A delta jet almost as wide as a ruler is long, with swept wings and a forked tail. It rolls on two wheels.',
    steps: [
      ['Body', 'Lay the slim 3-hole block flat. Push a pin into its middle hole and into one end hole. Press holes 3 and 4 of a 5-hole strip onto them. Two holes stick out at the back, one at the front.'],
      ['Wing', 'Press the middle hole of a 9-hole strip onto the pin that still shows, hole 4 of the short strip. The wing lies across the body.'],
      ['Left edge', 'Lay a 7-hole strip from the left wing tip back to the tail: hole 7 on hole 1 of the wing, hole 2 above hole 1 of the body strip. Bolt it to the wing with a short bolt and a nut.'],
      ['Right edge and tail', 'Do the same on the right with a medium bolt and an orange ring between the strip and the wing. At the tail, push a medium bolt through both 7-hole strips, an orange ring and the body strip, and add a nut.'],
      ['Wheels and nose', 'Snap a small wheel into each side of the front hole of the block. Push a pin into the front end of the block and slide a red tube onto it.']
    ]
  },
  {
    id: 'train', name: 'Steam train', level: 'easy', kind: 'drives', make: train, view: [36, 16], rest: 0, move: 'Roll', loop: 1, sec: 4, tools: 'Hammer', tip: 'With the Creative Set you can also use the four large wheels and the thick 2-hole block: the engine then stands taller.',
    blurb: 'A little steam engine with a tall chimney, a round boiler door and a roof over the driver.',
    steps: [
      ['Wheels', 'Lay the wooden panel flat. Snap a small wheel into the two outer holes of each long edge.'],
      ['Boiler', 'Push a pin into the middle hole of the panel and into the hole in front of it. Press the slim 2-hole block onto them, standing on its narrow edge. Pin a disc to its front end.'],
      ['Chimney', 'Push a pin into the front hole on top of the boiler and slide a red tube onto it.'],
      ['Cab', 'Pin a red tube upright into each back corner hole of the panel and push a pin into the top of each. Push a pin into the free hole on top of the boiler. Press a white panel onto these three pins as the roof, hollow side down.'],
      ['Buffers', 'Push a pin into each hole of the back edge and slide two orange rings onto each.']
    ]
  },
  {
    id: 'tractor', name: 'Tractor', level: 'medium', kind: 'drives', make: tractor, view: [36, 14], rest: 0, move: 'Drive', loop: 1, sec: 5, tools: 'Hammer, spanner',
    blurb: 'A tractor with big rear wheels far apart, small front wheels close together, an exhaust pipe and a tow hook.',
    steps: [
      ['Frame and bonnet', 'Stand the slim 3-hole block on its narrow edge. Push a pin into the middle and the front hole on top and press the slim 2-hole block onto them, also on its narrow edge.'],
      ['Rear wheels', 'Fit a black ring around two discs. Push the long threaded rod through the back hole of the frame. On each side slide on a red tube and a disc with its ring, then add a nut.'],
      ['Front wheels', 'Push a short threaded rod through the front hole of the frame. On each side slide on an orange ring and a disc, then add a nut.'],
      ['Tow hook', 'Push a pin into the back hole on top of the frame and press the hook onto it, pointing backwards.'],
      ['Exhaust and steering', 'Push a pin into both holes on top of the bonnet. Slide a red tube onto the front one. Press a crank and an orange ring onto the other, handle up and towards the back.']
    ]
  }
];
  })());
  /* ===== searched, part two: helicopter, fire truck, excavator and rocket, for the big set ===== */
  Object.assign(X, {
    helicopter: { field: '#59c9a5', ink: '#06301f', does: 'spins its rotor and four tail gears' },
    firetruck: { field: '#ff6257', ink: '#3b0603', does: 'rolls and raises its ladder' },
    excavator: { field: '#ffc933', ink: '#3a2b00', does: 'digs and swings round' },
    rocket: { field: '#7c8cff', ink: '#0b1040', does: 'rolls out and lifts off' }
  });
  add((() => {
const { list, sin, cos, mesh, meet, ang, lerp } = LIB;
const RS = KIT.PARTS.wheelS.r, RL = KIT.PARTS.wheelL.r;

/* ---------- Helicopter: hard. Nose towards -x. The rotor is a large gear on a blue pin with two 9-hole strips pinned across it.
   Four small gears along the tail strip mesh with it, so they whirl three times as fast. ---------- */
function helicopter(t) {
  const P = list(), A = 360 * t, Y = RS, bt = Y + 15.3, by = bt + 1.2 + 2.45, B = by + 2.45, top = B + 18.1;
  P.step(1);
  P('cube', [-32, Y, 0], [0, 0, 0]);
  P('pin', [-15.85, Y, 0], [30, 0, 0], { o: 'x' }); P('tube', [0, Y, 0], [50, 0, 0], { o: 'x' }); P('pin', [15.85, Y, 0], [75, 0, 0], { o: 'x' });
  P('b2t', [32, Y, 0], [100, 0, 0]);
  P.step(2);
  for (const x of [-32, 32]) P('pin', [x, bt + .6, 0], [0, 40, 0], { o: 'y' });
  P('w7', [-32, by, 0], [0, 80, 0], { o: 'y' });
  P.step(3);
  for (const q of [1, -1]) { P('wheelS', [-32, Y, 23.35 * q], [0, 0, 70 * q], { o: q > 0 ? '-z' : 'z' }); P('wheelS', [64, Y, 23.1 * q], [0, 0, 70 * q], { o: q > 0 ? '-z' : 'z' }); }
  P('pin', [-48.15, Y, 0], [-40, 0, 0], { o: 'x' }); P('pink', [-56, Y, 0], [-70, 0, 0], { o: 'x' });
  P.step(4);
  const g = [mesh([0, 0], 27, A, [64, 0], 9)]; for (let i = 1; i < 4; i++) g.push(mesh([32 + 32 * i, 0], 9, g[i - 1], [64 + 32 * i, 0], 9));
  [64, 96, 128, 160].forEach((x, i) => { P('pin', [x, B + .6, 0], [0, 40, 0], { o: 'y' }); P('gearS', [x, B + 8.2, 0], [0, 70, 0], { o: '-y', w: -g[i] }); });
  P.step(5);
  P('ring', [0, B + 2.25, 0], [0, 40, 0], { o: 'y' }); P('ring', [0, B + 6.75, 0], [0, 50, 0], { o: 'y' });
  P.turn([0, 0, 0], 'y', A, () => {
    P('gearL', [0, B + 11.1, 0], [0, 70, 0], { o: 'y' });
    for (const a of [40, 220]) P('pin', [32 * cos(a), top + .6, -32 * sin(a)], [0, 60, 0], { o: 'y' });
    P.turn([-128 * cos(40), 0, 128 * sin(40)], 'y', 40, () => P('w9', [-128 * cos(40), top + 3.65, 128 * sin(40)], [0, 90, 0], { o: 'y' }));
    P.step(6);
    for (const a of [130, 310]) { P('pin', [32 * cos(a), top + .6, -32 * sin(a)], [0, 60, 0], { o: 'y' }); P('ring', [32 * cos(a), top + 3.45, -32 * sin(a)], [0, 70, 0], { o: 'y' }); }
    P.turn([-128 * cos(130), 0, 128 * sin(130)], 'y', 130, () => P('w9', [-128 * cos(130), top + 8.55, 128 * sin(130)], [0, 100, 0], { o: 'y' }));
    P('blue', [0, top + 11, 0], [0, 130, 0], { o: '-y' });
  });
  return { parts: P.out };
}

/* ---------- Fire truck: medium, Construction Set. Front towards +x. The cab block hangs on the front edge of the wooden panel and carries the front wheels.
   The ladder is two 9-hole strips that turn on one bolt through the long block; at rest it lies on the two red tubes. ---------- */
function firetruck(t) {
  const P = list(), roll = -t * 720, Y = RS, top = Y + 7.65, by = top + 1.2 + KIT.PARTS.b3.w / 2, cx = 47.5 + 1.2 + 7.3, ct = Y + 15.1, up = 25 + 47 * (.5 - .5 * cos(360 * t));
  P.step(1);
  P('panelW', [0, Y, 0], [0, 0, 0], { o: 'y' });
  for (const q of [1, -1]) P('pin', [48.1, Y, 16 * q], [40, 0, 0], { o: 'x' });
  P('b2s', [cx, Y, -16], [80, 0, 0], { o: '-x' });
  P.step(2);
  for (const q of [1, -1]) { P('pin', [cx, ct + .6, 16 * q], [0, 40, 0], { o: 'y' }); P('tube', [cx, ct + 1.2 + 15.3, 16 * q], [0, 70, 0], { o: 'y' }); }
  P.step(3);
  for (const x of [-32, 32]) P('pin', [x, top + .6, 0], [0, 40, 0], { o: 'y' });
  P('b3', [-32, by, 0], [0, 70, 0]);
  P.step(4);
  P.turn([-32, by, 0], 'z', up, () => {
    for (const q of [1, -1]) P('w9', [-32, by, 9.85 * q], [0, 70, 25 * q]);
    P.bolt('boltM', [-32, by], -12.3, 12.3);
    P.step(5);
    for (const x of [64, 224]) { for (const k of [-1, 0, 1]) P('ring', [x, by, 4.5 * k], [0, 50, 0]); P.bolt('boltM', [x, by], -12.3, 12.3); }
  });
  P.step(6);
  for (const q of [1, -1]) { P('wheelS', [-32, Y, 39.4 * q], [0, 0, 70 * q], { o: q > 0 ? '-z' : 'z', a: roll * q }); P('wheelS', [cx, Y, 39.5 * q], [0, 0, 70 * q], { o: q > 0 ? '-z' : 'z', a: roll * q }); }
  return { parts: P.out };
}

/* ---------- Excavator: hard. Front towards +x. Two 7-hole strips and the wooden panel are the undercarriage. The house is the thick block:
   a threaded rod through its back hole is the turntable, a rod through its front hole carries the boom. ---------- */
function excavator(t) {
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, mix = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
  const P = list(), Y = RL, Q = KIT.PARTS, rt = Q.ring.t, sy = Y + Q.b2s.d / 2, py = sy + Q.red5.t, top = py + Q.panelW.t, hy = top + rt + Q.nut.t + Q.b2t.w / 2, ht = hy + Q.b2t.w / 2, dk = ht + Q.b3.d;   /* top of the axle blocks, of the red strips, of the panel; middle and top of the house block; top of the deck */
  /* hinge of the bucket (x, y) and the bucket's own angle: reach, dig, lift, then swing, tip out and come back */
  const K0 = [178, 98, -62], K1 = [166, 87, -104], K2 = [150, 150, -108]; let k, swing = 0;
  if (t < .18) k = mix(K0, K1, sm(t / .18));
  else if (t < .4) k = mix(K1, K2, sm((t - .18) / .22));
  else if (t < .62) { k = K2; swing = 70 * sm((t - .4) / .22); }
  else if (t < .72) { k = [K2[0], K2[1], lerp(K2[2], -58, sm((t - .62) / .1))]; swing = 70; }
  else { const u = sm((t - .72) / .28); k = mix([K2[0], K2[1], -58], K0, u); swing = 70 * (1 - u); }
  const piv = [32, hy], h = [k[0], k[1]], C = k[2], E = meet(piv, 128, h, 96), A = ang(piv, E), S = ang(E, h);
  P.step(1);
  for (const x of [-64, 64]) P('b2s', [x, Y, -16], [0, 0, 0], { o: 'yz' });
  for (const q of [1, -1]) P('red5', [-64, sy + Q.red5.t / 2, 16 * q], [0, 50, 0], { o: 'y' });
  for (const x of [-64, 64]) { P('boltM', [x, Y - Q.b2s.d / 2, 16], [0, -70, 0], { o: 'y' }); P('nut', [x, py, 16], [0, 60, 0], { o: 'y' }); P('pin', [x, py + .6, -16], [0, 50, 0], { o: 'y', bare: 1 }); }
  P.step(2);
  for (const q of [1, -1]) for (const x of [-64, 64]) P('wheelL', [x, Y, 44.55 * q], [0, 0, 80 * q], { o: q > 0 ? '-z' : 'z' });
  P.step(3);
  P('panelW', [0, py + Q.panelW.t / 2, 0], [0, 60, 0], { o: 'y' });
  for (const q of [1, -1]) {
    P('boltM', [-32 * q, top, 16 * q], [0, 90, 0], { o: '-y' }); P('nut', [-32 * q, sy, 16 * q], [0, -60, 0], { o: '-y' });
    for (const x of [0, 32 * q]) P('pin', [x, sy - .6, 16 * q], [0, -50, 0], { o: 'y', bare: 1 });
  }
  P.step(4);
  P('nut', [0, py, 0], [0, -60, 0], { o: '-y', w: 30 });
  P('ring', [0, top + rt / 2, 0], [0, 40, 0], { o: 'y' });
  P.turn([0, 0, 0], 'y', swing, () => {
    P('rodL', [0, py - Q.nut.t + Q.rodL.L / 2, 0], [0, 150, 0], { o: 'y' });
    P('nut', [0, top + rt, 0], [0, 50, 0], { o: 'y' });
    P('b2t', [0, hy, 0], [0, 70, 0]);
    P('b3', [-64, ht + Q.b3.d / 2, 0], [0, 90, 0], { o: 'y' });
    for (let i = 0; i < 4; i++) P('ring', [0, dk + rt * (i + .5), 0], [0, 100 + 8 * i, 0], { o: 'y' });      /* the exhaust stack */
    P('nut', [0, dk + 4 * rt, 0], [0, 140, 0], { o: 'y' });
    P.step(5);
    P('pin', [32, ht + .6, 0], [0, 40, 0], { o: 'y' }); P('cube', [32, ht + 1.2 + Q.cube.w / 2, 0], [0, 70, 0]);
    P('pin', [32, ht + 1.2 + Q.cube.w + .6, 0], [0, 90, 0], { o: 'y' }); P('pink', [32, ht + 1.2 + Q.cube.w + 8.45, 0], [0, 110, 0], { o: '-y' });
    P.step(6);
    for (const q of [1, -1]) { P('ring', [32, hy, 17.4 * q], [0, 0, 50 * q]); P('w5', [32, hy, 23.5 * q], [0, 0, 80 * q], { a: A }); }
    P.rod('rodS', piv, -26, 26);
    P.step(7);
    for (const q of [1, -1]) P('w4', [E[0], E[1], 18.5 * q], [60, 30, 0], { a: S });
    P('tube', [E[0], E[1], 0], [0, 50, 0]); P.rod('rodS', E, -26, 26);
    P.step(8);
    P('bucket', [h[0], h[1], 0], [80, 0, 0], { o: '-z', a: C });
    P.rod('rodS', h, -21, 21);
  });
  return { parts: P.out };
}

/* ---------- Rocket: hard. The pad rolls on four large wheels. The rocket only stands on its four boosters, so it can lift off;
   the arm at the top of the tower swings up first. ---------- */
function rocket(t) {
  const P = list(), Y = RL, top = Y + 7.65, y1 = top + 43.1, arm = 80 * Math.min(1, t / .35), rise = t < .4 ? 0 : 70 * Math.pow((t - .4) / .6, 2), my = top + 1.2 + 15.4 + 32, RX = -16, ny = y1 + 32 + 15.55 + 1.2, ax = 47.5 + 1.2 + 7.3;
  P.turn([RX, 0, 0], 'y', 45, () => {
    P.step(1);
    P('b2t', [RX, y1, 0], [0, 0, 0], { a: 90 });
    P('pin', [RX, y1 - 15.55 - .6, 0], [0, -30, 0], { o: 'y' }); P('pink', [RX, y1 - 15.55 - 8.45, 0], [0, -60, 0], { o: 'y' });
    P.step(2);
    for (let k = 0; k < 4; k++) P.turn([RX, 0, 0], 'y', 90 * k, () => {
      P('pin', [RX + 15.75, y1, 0], [40, 0, 0], { o: 'x' });
      P('elbow', [RX + 31.55, y1, 0], [70, 0, 0], { a: 180 });
      P('pin', [RX + 31.55, y1 - 11.9, 0], [70, -30, 0], { o: 'y' });
      P('tube', [RX + 31.55, y1 - 27.8, 0], [70, -60, 0], { o: 'y' });
    });
    P.step(3);
    P('pin', [RX, ny - .6, 0], [0, 40, 0], { o: 'y' }); P('cube', [RX, ny + 15.15, 0], [0, 70, 0]);
    P('pin', [RX, ny + 30.3 + .6, 0], [0, 90, 0], { o: 'y' }); P('round', [RX, ny + 30.3 + 1.2 + 15.2, 0], [0, 110, 0]);
    P('pin', [RX, ny + 15.15, -15.8], [0, 0, -40]); P('pink', [RX, ny + 15.15, -23.65], [0, 0, -70]);
  }, [0, rise, 0]);
  P.step(4);
  P('panelW', [0, Y, 0], [0, -60, 0], { o: 'y', hang: 1 });
  for (const q of [1, -1]) P('wheelL', [-32, Y, 44.45 * q], [0, 0, 80 * q], { o: q > 0 ? '-z' : 'z' });
  for (const q of [1, -1]) P('pin', [48.1, Y, 16 * q], [40, 0, 0], { o: 'x' });
  P('b2s', [ax, Y, -16], [80, 0, 0], { o: '-x' });
  for (const q of [1, -1]) P('wheelL', [ax, Y, 44.55 * q], [0, 0, 80 * q], { o: q > 0 ? '-z' : 'z' });
  P.step(5);
  for (const q of [1, -1]) {
    P('pin', [32, top + .6, 16 * q], [0, 40, 0], { o: 'y' });
    P('b3', [32, top + 1.2 + 15.4, 16 * q], [0, 80, 0], { a: 90 });
    P('w5', [32, my, 6.15 * q], [0, 110, 0], { a: 90 });
  }
  for (const k of [0, 1]) { P('ring', [32, my + 32 * k, 0], [0, 140, 0]); P.rod('rodS', [32, my + 32 * k], -23.4, 23.4); }
  P.step(6);
  P.turn([32, my + 128, 0], 'z', -arm, () => P('w5', [32, my + 128, 0], [-60, 40, 0], { a: 180 }));
  P.bolt('boltM', [32, my + 128], -8.6, 8.6);
  return { parts: P.out };
}

return [
  {
    id: 'helicopter', name: 'Helicopter', level: 'hard', kind: 'moves', make: helicopter, view: [-50, 20], rest: .04, move: 'Spin', loop: 1, sec: 6, tools: 'Hammer', tip: 'Best on a smooth floor or a table.',
    blurb: 'A helicopter with a rotor wider than its body. Spin the rotor and four small gears whirl along the tail, three times as fast.',
    steps: [
      ['Body', 'Push a pin into one end of the cube and slide a red tube onto it. Push a pin into the other end of the tube and press the thick 2-hole block onto it.'],
      ['Tail', 'Push a pin into the top of the cube and into the nearer top hole of the thick block. Press holes 1 and 3 of a 7-hole strip onto them. The long end points back.'],
      ['Wheels and nose', 'Snap a small wheel into each side of the cube and into each side of the thick block, at its back hole. Pin a pink lamp to the front of the cube, open side first.'],
      ['Tail gears', 'Push a pin into holes 4, 5, 6 and 7 of the tail strip and press a small gear onto each, flat side down. Their teeth mesh.'],
      ['Rotor', 'Lay two orange rings on hole 2 of the tail strip and a large gear on them, flat side up, so that it meshes with the first small gear. Push a pin into two opposite outer holes of the gear and press the middle of a 9-hole strip onto them, holes 4 and 6.'],
      ['Second blade', 'Push a pin into the other two outer holes and slide an orange ring onto each. Press the second 9-hole strip onto them, across the first. Push a blue pin down through the middle of both strips, the gear, the rings and the tail strip.']
    ]
  },
  {
    id: 'firetruck', name: 'Fire truck', level: 'medium', kind: 'drives', make: firetruck, view: [32, 14], rest: 0, move: 'Raise', loop: 1, sec: 5, tools: 'Hammer, spanner', tip: 'Best on a smooth floor or a table.',
    blurb: 'A fire truck with two red lights and a long ladder that swings up over the cab.',
    steps: [
      ['Frame and cab', 'Lay the wooden panel flat. Push a pin into both holes of one short edge and press a slim 2-hole block onto them, across the truck.'],
      ['Lights', 'Push a pin into both holes on top of the cab and slide a red tube onto each.'],
      ['Ladder base', 'Push a pin into the first and the last hole of the middle row of the panel. Press the slim 3-hole block onto them, standing on its narrow edge.'],
      ['Ladder', 'Hold hole 1 of a 9-hole strip against each side of the block, at the hole furthest from the cab. Push a medium bolt through all three and add a nut. Tighten it just enough that the ladder stays up when you raise it. Lay the ladder down on the two red lights.'],
      ['Rungs', 'At hole 4 and at hole 9, put three orange rings between the two strips, push a medium bolt through and add a nut.'],
      ['Wheels', 'Snap a small wheel into each end of the cab block. Snap the other two into the long edges of the panel, at the holes furthest from the cab.']
    ]
  },
  {
    id: 'excavator', name: 'Excavator', level: 'hard', kind: 'moves', make: excavator, view: [32, 16], rest: 0, move: 'Dig', loop: 1, sec: 7, tools: 'Hammer, spanner, pliers',
    blurb: 'An excavator whose house swings round on a turntable. The two-part arm reaches out, digs and curls the bucket in.',
    steps: [
      ['Axles', 'Lay the two slim 2-hole blocks flat, side by side and a hand apart. Lay two red strips across them, with holes 1 and 5 on the holes of the blocks. On one strip, push a medium bolt up through each block and the strip and tighten a nut on top. On the other strip, push a pin down through holes 1 and 5 into the blocks.'],
      ['Wheels', 'Snap a large wheel into each end of the two blocks.'],
      ['Deck', 'Lay the wooden panel on the red strips, with its two long rows on holes 2, 3 and 4. Push a medium bolt down through one corner hole and the strip, and another through the corner diagonally across, and tighten a nut underneath each. From below, push a pin through the other four holes of the strips into the panel.'],
      ['Turntable', 'Push a long threaded rod up through the middle hole of the panel, with a nut below, between the red strips. From above, slide on an orange ring and screw a nut down onto it, just loose enough that the rod still turns. Slide on the thick 2-hole block at its back hole, then a slim 3-hole block at its last hole, pointing to the back. Add four orange rings as the exhaust and tighten a nut on top.'],
      ['Cab', 'Pin the cube on top of the thick block, at the front hole, and a pink lamp on top of the cube, open side down.'],
      ['Boom', 'Push a short threaded rod through the front hole in the side of the thick block. On each side slide on an orange ring and hole 1 of a 5-hole strip, then add a nut.'],
      ['Arm', 'Hold a 4-hole strip against the inside of each boom strip, hole 1 on hole 5, with a red tube between them. Push a short threaded rod through and add a nut on each end.'],
      ['Bucket', 'Hold the bucket between the ends of the arm, open side towards the cab. Push the last short threaded rod through the arm and the two outer plates of the bucket and add two nuts.']
    ]
  },
  {
    id: 'rocket', name: 'Rocket', level: 'hard', kind: 'stands', make: rocket, view: [-38, 10], rest: 0, move: 'Launch', loop: 0, sec: 4, tools: 'Hammer, spanner',
    blurb: 'A rocket on four boosters, rolled out to its launch tower. Swing the arm away, count down and lift off.',
    steps: [
      ['Rocket body', 'Take the thick 2-hole block as the body. Push a pin into one end and press a pink lamp onto it as the engine.'],
      ['Boosters', 'Push a pin into each of the four sides of the body, at the hole next to the engine. Press the long arm of a black elbow onto each, short arm down. Push a pin into each short arm and slide a red tube onto it. Now the rocket stands on its four tubes.'],
      ['Nose', 'Pin the cube on top of the body and the round-top block on top of the cube. Pin a pink lamp to one side of the cube as the window.'],
      ['Crawler', 'Lay the wooden panel flat. Snap a large wheel into each long edge, at the hole nearest one end. At the other end, push a pin into both holes of the short edge, press a slim 2-hole block onto them and snap a large wheel into each end of that block.'],
      ['Tower', 'In the row of three holes next to that block, push a pin into the two outer holes and stand a slim 3-hole block on each, on its end. Hold a 5-hole strip against the inside of each block, holes 1 and 2 on the two upper holes. Push a short threaded rod through each of these two holes, with an orange ring between the strips, and add a nut on both ends.'],
      ['Arm', 'Put the last 5-hole strip between the tops of the two tower strips. Push a medium bolt through hole 5 of the tower strips and hole 1 of the arm, and add a nut. Stand the rocket under the arm, turned so that no booster points at the tower. Swing the arm up before lift-off.']
    ]
  }
];
  })());
  /* ===== asked for: what owners search for and the site did not have yet (26 Dec 2026) ===== */
  Object.assign(X, {
    fishingrod: { field: '#8fd3c8', ink: '#06302a', does: 'reels in a fish' },
    ship: { field: '#3d8bd9', ink: '#04162b', does: 'rolls under three white sails' },
    steamer: { field: '#6cc5f0', ink: '#06283a', does: 'rolls and turns its paddle wheel' },
    trex: { field: '#ff8552', ink: '#3b1300', does: 'rolls and bites' },
    dino: { field: '#7bd389', ink: '#0d2b14', does: 'rolls and nods its neck' },
    garbagetruck: { field: '#9fd356', ink: '#15300a', does: 'rolls and lifts its tailgate' },
    binlorry: { field: '#ffd166', ink: '#3a2a00', does: 'rolls and tips its bin' }
  }
);
  add((() => {
const { list, sin, cos, lerp } = LIB, Q = KIT.PARTS;
const RD = Q.disc.r, RS = Q.wheelS.r;
const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/* ---------- Bin lorry: Starter Set. Front towards +x. One block lies as the frame, the other stands as the cab and carries the front axle.
   One arm turns on a bolt through the cab, with the crank as a spacer; a yellow T-tube hangs on a pin at its end as the bin, a lamp is its lid. ---------- */
/* T. rex: the two digger buckets are its jaws. The neck is a 3-3-5 triangle of strips, the legs an even-sided one, and two slim blocks at the tail keep the heavy head up. */
const TR = (() => {
  const S = k => [-25.6 * k, -19.2 * k], add = (p, d, a) => [p[0] + d * cos(a), p[1] + d * sin(a)], dg = Math.PI / 180;
  const E = add(S(3), 96, 217 + Math.acos((96 * 96 * 2 - 160 * 160) / (2 * 96 * 96)) / dg);
  const W = add(S(4), Math.sqrt(128 * 128 - 64 * 64), -53.13);
  const d = Math.hypot(W[0] - S(6)[0], W[1] - S(6)[1]), b = Math.atan2(W[1] - S(6)[1], W[0] - S(6)[0]) / dg, T = add(S(6), 64, b - Math.acos((64 * 64 + d * d - 160 * 160) / (2 * 64 * d)) / dg);
  const f = Math.atan2(T[1] - W[1], T[0] - W[0]) / dg, D = Math.hypot(T[0] - W[0], T[1] - W[1]), rho = 180 + Math.asin(6.65 / D) / dg - f;   /* tilt that puts the large and the small wheels on the floor */
  const g = p => { const x = p[0] - W[0], y = p[1] - W[1]; return [x * cos(rho) - y * sin(rho), 30.7 + x * sin(rho) + y * cos(rho)]; };
  return { S: k => g(S(k)), E: g(E), W: g(W), T: g(T), rho, ang: (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) / dg };
})();
function trex(t) {
  const P = list(), { S, E, W, T, rho, ang } = TR, za = -6.95, zb = -2.05, zc = 2.85, zd = 7.75, zo = 12.65, zi = -11.85, zt0 = -21.75, zt1 = 17.65;
  const u = t < .5 ? sm(t / .45) : sm((1 - t) / .45), jaw = lerp(1, -30, u);
  const strip = (type, p, q, z, f) => P(type, [p[0], p[1], z], f, { a: ang(p, q) }), U = S(0), M = S(1);
  P.step(1);
  strip('w7', U, M, zb, [0, 0, 0]);
  P.turn([U[0], U[1], 0], 'x', 180, () => P('bucket', [U[0], U[1], 0], [60, -30, 0], { a: 53 - rho }));
  P('ring', [U[0], U[1], -8.95], [-30, 40, 0]); P('ring', [U[0], U[1], 2.65], [-30, 40, 0]); P('ring', [U[0], U[1], 7.15], [-36, 48, 0]);
  P.bolt('boltL', U, -15.6, 15.6);
  P.bolt('boltS', M, -4.5, 4.7);
  P.step(2);
  P('ring', [...S(3), 2.65], [0, 0, 40]);
  strip('w4', S(3), E, zd, [0, 0, 60]);
  P.bolt('boltM', S(3), -4.5, 10.2);
  P.step(3);
  strip('w6', S(6), E, zc, [-60, 0, 0]);
  P('bucket', [E[0], E[1], 0], [60, -30, 0], { a: 53 + rho + jaw });
  P('ring', [E[0], E[1], -9.05], [-30, -40, 0]); P('ring', [E[0], E[1], -4.55], [-36, -48, 0]);
  P.bolt('boltL', E, -15.6, 15.6);
  P.step(4);
  for (const z of [za, zd]) strip('w5', S(6), W, z, [0, 0, z < 0 ? -50 : 50]);
  for (const z of [-14.8, -10.3, 12.45]) P('ring', [...S(6), z], [0, 0, z < 0 ? -60 : 60]);
  for (const z of [zt0, zt1]) strip('w3', S(6), T, z, [0, 0, z < 0 ? -80 : 80]);
  P.rod('rodM', S(6), zt0 - 2.45, zt1 + 2.45);
  P.step(5);
  P('ring', [...S(2), -6.95], [0, 0, -40]); P('ring', [...S(2), 2.65], [0, 0, 40]); P('ring', [...S(2), 7.15], [0, 0, 50]);
  for (const z of [zi, zo]) strip('red5', S(2), W, z, [0, 0, z < 0 ? -70 : 70]);
  P.rod('rodM', S(2), -14.3, 15.1);
  P.step(6);
  strip('w6', W, T, zb, [30, -60, 0]);
  P('ring', [...W, 2.65], [30, -40, 0]);
  for (const q of [1, -1]) { const z = q > 0 ? 15.1 : -14.3; P('nut', [...W, z], [0, 0, 40 * q], { o: q > 0 ? 'z' : '-z' }); P('nut', [...W, z + 8.2 * q], [0, 0, 50 * q], { o: q > 0 ? 'z' : '-z' }); P('disc', [...W, z + 20.9 * q], [0, 0, 60 * q]); P('tyre', [...W, z + 20.9 * q], [0, 0, 60 * q]); }
  P.rod('rodL', W, -14.3 - 25.4, 15.1 + 25.4);
  P.step(7);
  { const k = ang(T, W), H = [T[0] + 64 * cos(k), T[1] + 64 * sin(k)];
    for (const q of [1, -1]) P('b3', [T[0], T[1], q > 0 ? 7.8 : -11.9], [-70, 0, 0], { a: k });
    P.bolt('boltL', H, -19.3, 15.2);
    for (const q of [1, -1]) P('disc', [...T, q > 0 ? zt1 + 2.45 + 4.5 : zt0 - 2.45 - 4.5], [0, 0, 90 * q]);
    P.rod('rodM', T, zt0 - 2.45 - 9, zt1 + 2.45 + 9); }
  P.step(8);
  P('crank', [...S(2), 23.3], [0, 0, 60], { o: 'z', a: -70 }); P('nut', [...S(2), 27.9], [0, 0, 80]);
  P('crank', [...S(2), -22.5], [0, 0, -60], { o: '-z', a: -70 }); P('nut', [...S(2), -27.1], [0, 0, -80], { o: '-z' });
  return { parts: P.out };
}
/* Stern-wheeler for the Starter Set: the two back discs carry eight pins as paddles and turn as the boat rolls. */
function steamer(t) {
  const P = list(), Y = RD, fx = 95.9, top = Y + 15.1, dk = top + 4.9, roll = -360 * t;
  P.step(1);
  P('b2s', [0, Y, 0], [0, 0, 0]);
  P('pin', [47.95, Y, 0], [40, 0, 0], { o: 'x' });
  P('b2s', [63.9, Y, 0], [80, 0, 0]);
  P.step(2);
  for (const q of [1, -1]) P('w5', [0, Y, 9.75 * q], [0, 0, 50 * q]);
  for (const q of [1, -1]) P('disc', [fx, Y, 16.7 * q], [0, 0, 60 * q], { a: roll });
  P.bolt('boltL', [fx, Y], 21.2, -21.2);
  P.step(3);
  for (const q of [1, -1]) { P('ring', [0, Y, 14.45 * q], [0, 0, 50 * q]); P('disc', [0, Y, 21.2 * q], [0, 0, 60 * q], { a: roll }); }
  P.rod('rodM', [0, Y], -27, 27);
  P.step(4);
  P.turn([0, Y, 0], 'z', roll, () => { for (const q of [1, -1]) for (const h of KIT.DISC_HOLES.slice(1)) P('pin', [h[0], Y + h[1], 26.3 * q], [0, 0, 40 * q], { o: 'z', bare: true }); });
  P.step(5);
  for (const x of [0, 32, 63.9, fx]) P('pin', [x, top + .6, 0], [0, 50, 0], { o: 'y' });
  P('pink', [0, top + 1.2 + 7.25, 0], [0, 70, 0], { o: '-y' });
  P('tee', [32, top + .6 + 34, 0], [0, 80, 0], { o: 'xy', a: 180 });
  P('crank', [63.9, top + 1.2, 0], [0, 60, 0], { o: 'y', w: -90 });
  P('pink', [fx, top + 1.2 + 7.25, 0], [0, 70, 0], { o: '-y' });
  return { parts: P.out };
}
/* Sailing ship: three blocks between two 7-hole strips are the hull, a 9-hole strip is the mast.
   Mast, hull and the two 6-hole strips make two 3-4-5 triangles (96, 128, 160 mm), so the mast cannot lean. The three white panels are the sails. */
function ship(t) {
  const P = list(), Y = 30.7, roll = -360 * t, zs = 9.85, zm = 14.75, m = [96, Y];
  P.step(1);
  P('b2s', [0, Y, 0], [0, 0, 0]); P('b3', [64, Y, 0], [0, 0, 0]); P('b2s', [160, Y, 0], [0, 0, 0]);
  for (const q of [1, -1]) P('w7', [0, Y, zs * q], [0, 0, 50 * q]);
  for (const x of [32, 64, 128, 160]) P('blue', [x, Y, -12.3], [0, 0, -80], { o: 'z' });
  P.step(2);
  P('w9', [...m, zm], [0, 0, 60], { a: 90 });
  P.bolt('boltL', m, -12.3, 17.2);
  P.step(3);
  for (const c of [48, 112, 176]) P('panelP', [96, Y + c, 4.75], [0, 0, -90]);
  for (const k of [1, 2, 3, 5]) P.bolt('boltM', [96, Y + 32 * k], 17.2, -2.8);
  P.bolt('boltL', [96, Y + 192], 17.2, -2.8);
  P.step(4);
  P('ring', [96, Y + 128, -5.55], [0, 0, -40]); P('ring', [96, Y + 128, -10.05], [0, 0, -50]);
    P('w6', [192, Y, -14.75], [0, 0, -70], { a: 180 - 53.13 });
  P('w6', [0, Y, -19.65], [0, 0, -80], { a: 53.13 });
  P.bolt('boltL', [96, Y + 128], -22.1, 17.2);
  P.step(5);
  P('ring', [0, Y, -14.55], [-50, 0, 0]);
  P('nut', [0, Y, -22.1], [0, 0, -60], { o: '-z' }); P('nut', [0, Y, 12.3], [0, 0, 40]); P('nut', [0, Y, 20.5], [0, 0, 50]);
  for (const z of [-34.8, 33.2]) { P('disc', [0, Y, z], [0, 0, 70 * Math.sign(z)], { a: roll }); P('tyre', [0, Y, z], [0, 0, 70 * Math.sign(z)], { a: roll }); }
  P.rod('rodL', [0, Y], -39.3, 37.7);
  P.step(6);
  P('nut', [192, Y, -17.2], [0, 0, -60], { o: '-z' }); P('nut', [192, Y, 12.3], [0, 0, 40]); P('nut', [192, Y, 20.5], [0, 0, 50]);
  for (const z of [-29.9, 33.2]) { P('disc', [192, Y, z], [0, 0, 70 * Math.sign(z)], { a: roll }); P('tyre', [192, Y, z], [0, 0, 70 * Math.sign(z)], { a: roll }); }
  P.rod('rodL', [192, Y], -34.4, 37.7);
  P.step(7);
  { const c = Y + 15.1 + .6 + 16.2, r = c + 15.2 + 1.2 + 15.2;
    P('pin', [0, Y + 15.1 + .6, 0], [0, 40, 0], { o: 'y' }); P('cube', [0, c, 0], [0, 70, 0]);
    P('pin', [0, c + 15.2 + .6, 0], [0, 90, 0], { o: 'y' }); P('round', [0, r, 0], [0, 110, 0]); }
  P('pin', [207.35 + .6, Y, 0], [40, 0, 0], { o: 'x' }); P('pink', [207.35 + 1.2 + 7.25, Y, 0], [70, 0, 0], { o: '-x' });
  P('pin', [192, Y + 15.1 + .6, 0], [0, 40, 0], { o: 'y' }); P('pink', [192, Y + 15.1 + 1.2 + 7.25, 0], [0, 70, 0], { o: '-y' });
  return { parts: P.out };
}
/* Fishing rod: two 9-hole strips make a rod of 46 cm. The string spool with a crank is the reel, the string runs over a red tube at the tip.
   The fish is a red strip with a lamp as its eye; the hook goes through its top hole. */
function fishingrod(t) {
  const P = list(), al = 32, u = t < .5 ? sm(t / .45) : sm((1 - t) / .45), len = lerp(170, 70, u), wind = -len / 16 * 180 / Math.PI;
  const W = (x, y) => [x * cos(al) - y * sin(al), x * sin(al) + y * cos(al)], tip = W(448, 0), sp = W(96, 0), hx = tip[0] + 7, hy = tip[1] - len, zr = -15, F = 42;
  P.turn([0, 0, 0], 'z', al, () => {
    P.step(1);
    P('w9', [0, 0, 0], [0, 0, 0]);
    P('w9', [192, 0, 4.9], [0, 0, 50]);
    for (const x of [192, 224]) P.bolt('boltS', [x, 0], -2.45, 7.35);
    P.step(2);
    P('b2s', [0, 0, -9.75], [0, 0, -50]);
    for (const x of [0, 32]) P.bolt('boltM', [x, 0], 2.45, -17.05);
    P.step(3);
    P('spool', [96, 0, -21], [0, 0, -80], { a: wind });
    P('ring', [96, 0, 5], [0, 0, 50]);
    P('crank', [96, 0, 7.25], [0, 0, 60], { a: wind });
    P('nut', [96, 0, 11.85], [0, 0, 80]);
    P.step(4);
    P('tube', [448, 0, -12.85], [0, 0, -50]);
    P.bolt('boltL', [448, 0], 7.35, -28.15);
  });
  P.step(5);
  P.turn([hx, hy, zr], 'y', 90, () => P('hook', [hx, hy, zr], [0, -60, 0], { hang: 1 }));
  P.step(6);
  P('red5', [hx, hy - F, zr], [0, -90, 0], { a: -90, hang: 1 });
  P('pin', [hx, hy - F - 32, zr + 2.85], [0, 0, 40], { o: 'z' }); P('pink', [hx, hy - F - 32, zr + 10.7], [0, 0, 70], { o: '-z' });
  P('pin', [hx, hy - F - 128, zr - 2.85], [0, 0, -40], { o: 'z' }); P('w3', [hx - 32, hy - F - 128, zr - 5.9], [0, 0, -70]);
  const rope = [[sp[0] - 16 * sin(al), sp[1] + 16 * cos(al)], [tip[0] - 7 * sin(al), tip[1] + 7 * cos(al)], [tip[0] + 7, tip[1]], [hx, hy + 9]];
  return { parts: P.out, rope: { pts: rope.map(p => [p[0], p[1], zr]), s: 7 } };
}
function dino(t) {
  const P = list(), Y = RD, cx = 63.65, py = Y + 32, T0 = 4, T1 = 42;
  const u = t < .5 ? sm(t / .45) : sm((1 - t) / .45), th = lerp(T0, T1, u);
  P.step(1);
  P('b2s', [0, Y, 0], [0, 0, 0]);
  P('pin', [47.95, Y, 0], [40, 0, 0], { o: 'x' });
  P('b2s', [cx, Y, 0], [80, 0, 0], { a: 90 });
  P.step(2);
  P('w5', [-64, Y, -9.75], [0, 0, -50]);   /* the tail is also the side rail: on the rear bolt and the front rod, so hips and shoulders cannot fold */
  for (const x of [-64, -32]) P('pin', [x, Y, -6.7], [0, 0, 40], { o: 'z' });
  P('w5', [-160, Y, -3.65], [0, 0, 70]);   /* the long end of the tail is the counterweight of the neck */
  P('disc', [0, Y, 11.8], [0, 0, 60]); P('disc', [0, Y, -16.7], [0, 0, -60]);
  P.bolt('boltL', [0, Y], 16.3, -21.2);
  P.step(3);
  P('nut', [cx, Y, 7.3], [0, 0, 40]); P('nut', [cx, Y, 15.5], [0, 0, 50]);
  P('nut', [cx, Y, -12.2], [0, 0, -40], { o: '-z' }); P('ring', [cx, Y, -22.65], [0, 0, -50]);
  P('disc', [cx, Y, 28.2], [0, 0, 60]); P('disc', [cx, Y, -29.4], [0, 0, -60]);
  P('rodM', [cx, Y, -.6], [0, 0, 110]); P('nut', [cx, Y, 32.7], [0, 0, 70]); P('nut', [cx, Y, -33.9], [0, 0, -70], { o: '-z' });
  P.step(4);
  P.turn([cx, py, 0], 'z', th, () => {
    P('w7', [cx - 32, py, 9.75], [30, 40, 0]);
  });
  P('boltM', [cx, py, -7.3], [0, 0, -90]);
  P('nut', [cx, py, 12.2], [0, 0, 60]);
  P.step(5);
  P.turn([cx, py, 0], 'z', th, () => {
    P('pin', [cx + 160, py, 6.7], [0, 0, -40], { o: 'z' });
    P.turn([cx + 160, py, 0], 'z', -28, () => {
      P('w3', [cx + 128, py, 3.65], [0, 0, -70]);   /* pinned at its middle hole, so the head is in balance and does not droop on its one pin */
      P('pin', [cx + 192, py, 6.7], [0, 0, 40], { o: 'z' });
      P('pink', [cx + 192, py, 14.55], [0, 0, 70], { o: '-z' });
    });
  });
  P.step(6);
  P('pin', [0, Y + 15.1 + .6, 0], [0, 40, 0], { o: 'y' });
  P('pink', [0, Y + 15.1 + 1.2 + 7.25, 0], [0, 70, 0], { o: '-y' });
  P('pin', [-160, Y, -6.7], [0, 0, -40], { o: 'z' });
  P.turn([-160, Y, 0], 'z', 135, () => P('tee', [-160, Y, -17.3], [0, 0, -70], { o: 'xy', a: -90 }));
  return { parts: P.out };
}
function binlorry(t) {
  const P = list(), Y = RD, cx = 63.65, py = Y + 32, roll = 0, T0 = 6;
  const u = t < .5 ? sm(t / .45) : sm((1 - t) / .45), th = lerp(T0, 150, u), T = [cx + 64 * cos(th), py + 64 * sin(th)], s = -90 + (th - T0);
  P.step(1);
  P('b2s', [0, Y, 0], [0, 0, 0]);
  P('pin', [47.95, Y, 0], [40, 0, 0], { o: 'x' });
  P('b2s', [cx, Y, 0], [80, 0, 0], { a: 90 });
  P.step(2);
  P('w3', [0, Y, -9.75], [0, 0, -50]);   /* the side rail: on the rear bolt and the front rod, so frame and cab cannot fold */
  P('disc', [0, Y, 11.8], [0, 0, 60], { a: roll }); P('disc', [0, Y, -16.7], [0, 0, -60], { a: roll });
  P.bolt('boltL', [0, Y], 16.3, -21.2);
  P.step(3);
  P('nut', [cx, Y, 7.3], [0, 0, 40]); P('nut', [cx, Y, 15.5], [0, 0, 50]);
  P('nut', [cx, Y, -12.2], [0, 0, -40], { o: '-z' }); P('ring', [cx, Y, -22.65], [0, 0, -50]);
  P('disc', [cx, Y, 28.2], [0, 0, 60], { a: roll }); P('disc', [cx, Y, -29.4], [0, 0, -60], { a: roll });
  P('rodM', [cx, Y, -.6], [0, 0, 110]); P('nut', [cx, Y, 32.7], [0, 0, 70]); P('nut', [cx, Y, -33.9], [0, 0, -70], { o: '-z' });
  P.step(4);
  P.turn([cx, py, 0], 'z', th, () => {
    P('w3', [cx, py, 9.75], [30, 40, 0]);
    P('pin', [cx + 64, py, 6.7], [0, 0, -40], { o: 'z' });
  });
  P('boltM', [cx, py, -7.3], [0, 0, -90]);
  P('nut', [cx, py, 12.2], [0, 0, 60]);
  P.step(5);
  P('pin', [78.75 + .6, Y, 0], [40, 0, 0], { o: 'x' });
  P('pink', [78.75 + 1.2 + 7.25, Y, 0], [70, 0, 0], { o: '-x' });
  P('pin', [32, Y + 15.1 + .6, 0], [0, 40, 0], { o: 'y' });
  P('crank', [32, Y + 15.1 + 1.2, 0], [0, 60, 0], { o: 'y', w: -90 });
  P.step(6);
  P.turn([T[0], T[1], 0], 'z', s + 90, () => {
    P('tee', [T[0], T[1], -3.9], [0, 0, -70], { o: 'xy', a: -180 });
    P('pin', [T[0], T[1] - 31.35 - .6, -3.9], [0, -40, 0], { o: 'y' });
    P('pink', [T[0], T[1] - 31.35 - 1.2 - 7.25, -3.9], [0, -70, 0], { o: 'y' });
  });
  return { parts: P.out };
}

/* ---------- Garbage truck: hard, Creative Set. Front towards +x. The wooden panel is the frame. The body is two white panels bolted to a spine of two blocks.
   The tailgate is a digger bucket turned upside down: it hangs on the rod through the top back holes and swings up. ---------- */
function garbagetruck(t) {
  const P = list(), Y = RS, top = Y + 7.65, by = top + 1.2 + 15.1, bt = by + 15.1, uy = by + 32, cx = 47.5 + 1.2 + 14.95, ct = Y + 15.3, wy = ct + 1.2 + 15.1, wt = wy + 15.1, zc = 16.3 + 7.55, zo = 31.4;
  const lift = 30 * (t < .5 ? sm(t / .45) : sm((1 - t) / .45)), roll = 0;
  P.step(1);
  P('panelW', [0, Y, 0], [0, 0, 0], { o: 'y' });
  for (const q of [1, -1]) P('pin', [48.1, Y, 16 * q], [40, 0, 0], { o: 'x' });
  P('b2t', [cx, Y, -16], [80, 0, 0], { o: '-x' });
  for (const q of [1, -1]) P('wheelS', [cx, Y, 39.7 * q], [0, 0, 70 * q], { o: q > 0 ? '-z' : 'z', a: roll * q });
  P.step(2);
  for (const q of [1, -1]) P('pin', [cx, ct + .6, 16 * q], [0, 40, 0], { o: 'y' });
  P('b2s', [cx, wy, -16], [0, 70, 0], { o: '-x' });
  for (const q of [1, -1]) { P('pin', [cx + 14.95 + .6, Y, 16 * q], [40, 0, 0], { o: 'x' }); P('pink', [cx + 14.95 + 1.2 + 7.25, Y, 16 * q], [70, 0, 0], { o: '-x' }); }
  for (const q of [1, -1]) { P('pin', [cx, wt + .6, 16 * q], [0, 40, 0], { o: 'y' }); P('ring', [cx, wt + 1.2 + 2.25, 16 * q], [0, 60, 0], { o: 'y' }); }
  P.step(3);
  for (const x of [0, 32]) P('pin', [x, top + .6, 0], [0, 40, 0], { o: 'y' });
  P('b2s', [0, by, 0], [0, 70, 0]);
  for (const x of [0, 32]) P('pin', [x, bt + .6, 0], [0, 40, 0], { o: 'y' });
  P('b3', [-32, bt + 1.2 + 15.1, 0], [0, 90, 0]);
  P.step(4);
  const spacers = (x, y) => { for (const q of [1, -1]) for (const k of [0, 1]) P('ring', [x, y, (7.3 + 2.25 + 4.5 * k) * q], [0, 0, (30 + 10 * k) * q]); };
  spacers(0, by); spacers(32, by); spacers(32, uy);
  for (const p of [[0, by], [32, by], [32, uy]]) P('rodM', [p[0], p[1], 0], [0, 0, 110]);
  P.step(5);
  for (const q of [1, -1]) P('panelP', [0, by + 16, zc * q], [0, 0, 70 * q], { o: q > 0 ? 'z' : '-z' });
  for (const p of [[0, by], [32, by], [32, uy]]) for (const q of [1, -1]) P('nut', [p[0], p[1], zo * q], [0, 0, 70 * q], { o: q > 0 ? 'z' : '-z' });
  P.step(6);
  P('bucket', [-32, uy, 0], [-80, 0, 0], { a: 180 - lift });
  P.rod('rodM', [-32, uy], -zo, zo);
  P.step(7);
  for (const q of [1, -1]) P('wheelS', [-32, Y, 39.4 * q], [0, 0, 70 * q], { o: q > 0 ? '-z' : 'z', a: roll * q });
  for (const q of [1, -1]) { P('pin', [-48.1, Y, 16 * q], [-40, 0, 0], { o: 'x' }); P('pink', [-47.5 - 1.2 - 7.25, Y, 16 * q], [-70, 0, 0], { o: 'x' }); }
  return { parts: P.out };
}

return [
  {
    id: 'fishingrod', name: 'Fishing rod', level: 'medium', kind: 'unique', make: fishingrod, view: [20, 6], rest: .1, move: 'Reel in', loop: 1, sec: 4, hold: true, tools: 'Spanner, pliers',
    blurb: 'A fishing rod as long as your arm, with a reel that winds. Lower the hook, catch the red fish and reel it in.',
    why: 'The string spool becomes a real reel, and any piece with a hole can be a fish.',
    steps: [
      ['Rod', 'Lay the two 9-hole strips in a line so that the last two holes of one lie on the first two holes of the other. Join both pairs of holes with a short bolt and a nut.'],
      ['Grip', 'Hold a slim 2-hole block under the first two holes of the rod. Join each hole with a medium bolt and a nut.'],
      ['Reel', 'Push the shaft of the string spool through hole 4 of the rod from the side of the grip. Slide on an orange ring and a crank, then lock the crank with a nut.'],
      ['Tip', 'Push a long bolt through the last hole of the rod and through a red tube on the side of the spool. Add a nut.'],
      ['Line and hook', 'Lead the string from the spool over the red tube and tie the hook to its end.'],
      ['Fish', 'Push a pin into hole 2 of a red 5-hole strip and press a lamp onto it as the eye. Pin the middle hole of a 3-hole strip to hole 5 as the tail. Lay the fish on the floor, hook it through hole 1 and reel it in.']
    ]
  },

  {
    id: 'ship', name: 'Sailing ship', level: 'hard', kind: 'drives', make: ship, view: [28, 10], rest: 0, move: 'Sail', loop: 1, sec: 5, tools: 'Hammer, spanner, pliers', tip: 'Wheel the ship on a floor. It is 30 cm tall and tips if it is pushed from the side.',
    blurb: 'A tall ship with three white sails, a cabin at the stern and two lamps at the bow. It rolls on four rubber wheels.',
    why: 'Mast, hull and two slanted strips make triangles of 96, 128 and 160 mm, so the tall mast stands firm.',
    steps: [['Hull', 'Lay a slim 2-hole block, the slim 3-hole block and the other 2-hole block end to end. Hold a 7-hole strip against each side. Push a blue pin through holes 2, 3, 5 and 6, all the way in. Holes 1, 4 and 7 stay free.'],
      ['Mast', 'Stand the 9-hole strip against the right side of the hull, hole 1 on hole 4 of the hull. Join them with a long bolt from the left and a nut.'],
      ['Sails', 'Hold the three white panels against the left side of the mast, flat side to the left, one above the other. The two middle holes of each panel sit on two holes of the mast, from hole 2 to hole 7. Bolt holes 2, 3, 4 and 6 with medium bolts and hole 7 with a long bolt, heads on the mast, nuts on the sails. Hole 5 stays free.'],
      ['Rigging', 'Push a long bolt from the left through hole 1 of both 6-hole strips, two orange rings, the middle sail and hole 5 of the mast. Add a nut. Swing the strips down to the two ends of the hull, the inner one to the front.'],
      ['Back wheels', 'Push a long threaded rod through the back strip, an orange ring and hole 1 of the hull. Put a nut on the left and two nuts on the right. Add a disc with a black ring and a last nut on each side, loose enough that the wheels turn.'],
      ['Front wheels', 'Do the same at the front with the other long rod, without the orange ring.'],
      ['Stern cabin and lamps', 'Push a pin into the back hole on top of the hull and press the cube onto it. Push a pin into the top of the cube and press the round-top block onto it. Push a pin into the front end of the hull and one into the front hole on top, and press a lamp onto each.']]
  },

  {
    id: 'steamer', name: 'Paddle steamer', level: 'medium', kind: 'drives', make: steamer, view: [-148, 16], rest: 0, move: 'Paddle', loop: 1, sec: 5, tools: 'Hammer, spanner', tip: 'Best on a smooth floor or a table: the paddles pass just above the ground. In the Starter Set the lamps are blue and the discs are red.',
    blurb: 'A river boat with a paddle wheel at the back. Roll it along and the eight paddles go round.',
    why: 'Pins in the outer holes of the discs turn two plain wheels into a paddle wheel.',
    steps: [
      ['Hull', 'Lay the two slim 2-hole blocks on their narrow edges, end to end, and join them with a pin.'],
      ['Sides and front wheels', 'Hold a 5-hole strip against each side of the hull, hole 1 on the back hole. Push a long bolt through a disc, hole 4 of the strips and the front hole of the hull, and a second disc. Add a nut, loose enough that the discs turn.'],
      ['Paddle wheel', 'Push the threaded rod through hole 1 of the strips and the back hole of the hull. On each side slide on an orange ring and a disc. Add a nut on each end and leave a small gap, so that the discs turn.'],
      ['Paddles', 'Push a pin into each of the four outer holes of both back discs, from the outside.'],
      ['Funnel, helm and lamps', 'Push a pin into each of the four holes on top of the hull. Press a lamp onto the first and the last pin. Stand the yellow T-tube on the second pin as the funnel. Lay the crank on the third pin as the helm.']
    ]
  },

  {
    id: 'trex', name: 'T. rex', level: 'hard', kind: 'moves', make: trex, view: [32, 10], rest: .2, move: 'Chomp', loop: 1, sec: 3, tools: 'Spanner, pliers', tip: 'The long threaded rod (110 mm) is for the feet, the three medium ones (88 mm) for shoulders, hips and tail. Only the front discs get a black ring.',
    blurb: 'A tyrannosaurus on wheels. The two digger buckets are its jaws, and the lower one bites.',
    why: 'Both digger buckets become one big mouth, on a frame made of three triangles.',
    steps: [
      ['Spine and upper jaw', 'Turn one bucket upside down. Lay a 7-hole strip beside its middle plate, hole 1 between the two outer plates and hole 2 on the hole of the middle plate. Join hole 2 with a short bolt and a nut. Push a long bolt through the outer plates and hole 1, with one orange ring on one side of the strip and two on the other. Add a nut.'],
      ['Neck', 'Hold a 4-hole strip against hole 4 of the spine, on the side with the two rings, with one orange ring in between. Join them with a medium bolt and a nut. Leave it loose for now.'],
      ['Lower jaw', 'Lay a 6-hole strip against hole 7 of the spine, on the same side. Bring the free ends of both strips together, the 6-hole strip on the inside. Set the second bucket over them, open side up, and push a long bolt through its outer plates, two orange rings and both strips. Add a nut. Tighten it until the jaw stays where you put it.'],
      ['Hips', 'Push a medium threaded rod through hole 7 of the spine and the 6-hole strip. Slide a 5-hole strip onto each side as the legs. Then add two orange rings on the left and one on the right, a 3-hole strip on each side as the tail, and a nut on each end.'],
      ['Shoulders', 'Push a medium threaded rod through hole 3 of the spine, with one orange ring on the left and two on the right. Slide a red 5-hole strip onto each side and add a nut on each end. Swing the red strips down to the ends of the legs.'],
      ['Feet', 'Lay a 6-hole strip between the two legs, with an orange ring beside it on the right. Push the long threaded rod through the red strips, the legs and the strip. On each side add two nuts, a disc with a black ring on it, and a last nut, loose enough that the wheels turn.'],
      ['Tail', 'Lay a slim 3-hole block on each side of the last three holes of the 6-hole strip. Join them through the front hole with a long bolt and a nut. Push a medium threaded rod through the last hole, the two tail strips and a disc on each side. Add a nut on each end, loose enough that the discs turn.'],
      ['Arms', 'Slide a green crank onto each end of the rod at the shoulders, handle out and pointing down. Hold each with one more nut.']
    ]
  },

  {
    id: 'dino', name: 'Long-neck dinosaur', level: 'medium', kind: 'moves', make: dino, view: [30, 12], rest: .15, move: 'Nod', loop: 1, sec: 4, tools: 'Spanner', tip: 'In the Starter Set the lamps are blue and the discs are red.',
    blurb: 'A long-neck dinosaur on four wheels. It rolls, and its neck swings from the grass up to the treetops.',
    why: 'The whole Starter Set dinosaur: a 7-hole neck, a tail that also holds the body together, and a yellow head.',
    steps: [
      ['Hips and shoulders', 'Lay one slim 2-hole block on its narrow edge. Push a pin into one end. Stand the other block upright and press its lower hole onto the pin. The upright block is the shoulders.'],
      ['Tail and back wheels', 'Push two pins into holes 1 and 2 of a 5-hole strip and press holes 4 and 5 of the other 5-hole strip onto them. This is the long tail. Hold it against the right side of the blocks, hole 3 on the back hole of the lying block. Push a long bolt from the left through a disc, the block, the tail and a second disc. Add a nut, loose enough that the discs turn.'],
      ['Front wheels', 'Push the threaded rod through the lower side hole of the shoulders and hole 5 of the tail. On the left slide on two nuts, on the right one nut and an orange ring. Then add a disc and a last nut on each side, loose enough that the discs turn.'],
      ['Neck', 'Push a medium bolt through the upper side hole of the shoulders from the right, then through hole 2 of the 7-hole strip on the left. Add a nut. Tighten it until the neck stays where you put it.'],
      ['Head', 'Push a pin into hole 7 of the neck from the inside and press the middle hole of a 3-hole strip onto it. Push a pin into the front hole of this strip from the outside and press a lamp onto it as the eye. Turn the head so that it looks down a little.'],
      ['Spike and tail club', 'Push a pin into the back hole on top of the lying block and press the other lamp onto it. Push a pin into the last hole of the tail and press the bar of the yellow T-tube onto it.']
    ]
  },

  {
    id: 'garbagetruck', name: 'Garbage truck', level: 'hard', kind: 'moves', make: garbagetruck, view: [-142, 15], rest: 0, move: 'Lift', loop: 1, sec: 5, tools: 'Hammer, spanner, pliers', tip: 'Best on a smooth floor or a table. Use the small wheels: the large ones hit the tailgate.',
    blurb: 'A garbage truck with a white body, two orange lights and a yellow tailgate that swings up at the back.',
    why: 'The digger bucket hangs upside down as the tailgate, so the back looks like a real rear loader.',
    steps: [
      ['Cab base', 'Lay the wooden panel flat. Push a pin into both holes of one short edge and press the thick 2-hole block onto them, across the truck. This is the front. Snap a small wheel into each end of the block.'],
      ['Cab', 'Push a pin into both holes on top of the thick block and press a slim 2-hole block onto them. Add a pin and an orange ring on top of each end as the lights. Push a pin into both front holes of the thick block and press a pink lamp onto each.'],
      ['Spine', 'On top of the panel, push a pin into the middle hole and into the hole in front of it. Stand the other slim 2-hole block on them, on its narrow edge. Push a pin into both holes on top and press the slim 3-hole block onto them, so that it sticks out towards the back.'],
      ['Rods', 'Push a medium threaded rod through each side hole of the lower block and one through the front hole of the upper block. Slide two orange rings onto both ends of each rod.'],
      ['Body sides', 'Hold a white panel against each side, flat side out, so that the three rods come through its holes: two in the bottom row and one in the top row. Add a nut on each of the six rod ends.'],
      ['Tailgate', 'Turn the bucket upside down, open side to the back, and slide its two outer plates over the end of the upper block, between the white panels. Push the last medium threaded rod through the top back holes of the panels, the two plates and the block. Add a nut on each end, loose enough that the tailgate swings.'],
      ['Rear wheels and lights', 'Snap a small wheel into each long edge of the wooden panel, at the hole nearest the back. Push a pin into both holes of the back edge and press a pink lamp onto each.']
    ]
  },
  {
    id: 'binlorry', name: 'Bin lorry', level: 'medium', kind: 'moves', make: binlorry, view: [30, 14], rest: 0, move: 'Tip', loop: 1, sec: 5, tools: 'Spanner', tip: 'In the Starter Set the lamps are blue and the discs are red.',
    blurb: 'A small garbage truck for the Starter Set. Its arm swings a yellow bin over the cab and tips it out behind.',
    why: 'A front loader, like the trucks that lift a bin over the cab, from only 28 pieces.',
    steps: [
      ['Frame and cab', 'Lay one slim 2-hole block on its narrow edge. Push a pin into one end. Stand the other block upright and press its lower hole onto the pin. The upright block is the cab.'],
      ['Rear wheels and rail', 'Hold a 3-hole strip against the right side of both blocks, hole 1 on the back hole of the lying block and hole 3 on the lower hole of the cab. Push a long bolt from the left through a disc, the back hole of the block, the strip and a second disc. Add a nut, loose enough that the discs turn.'],
      ['Front wheels', 'Push the threaded rod through the lower side hole of the cab and hole 3 of the strip. On the left slide on two nuts, on the right one nut and an orange ring. Then add a disc and a last nut on each side, loose enough that the discs turn.'],
      ['Arm', 'Push a medium bolt through the upper side hole of the cab from the right, then through hole 1 of the other 3-hole strip on the left. Add a nut. Tighten it until the arm stays where you put it.'],
      ['Headlight and exhaust', 'Push a pin into the lower hole in the front of the cab and press the other lamp onto it. Push a pin into the free hole on top of the lying block and lay the crank on it, handle up and out to the side, as the exhaust pipe.'],
      ['Bin', 'Push a pin into hole 3 of the arm from the inside and press the bar of the yellow T-tube onto it. Push a pin into the end of the T-tube and press a lamp onto it as the lid. Turn the bin so that it hangs down.']
    ]
  }
];
  })());
  const SEATS = node ? (() => { try { return require('./seats.js'); } catch (e) { return {}; } })() : root.SEATS || {};
  IDEAS.BUILDS.forEach(b => { b.raw = b.make; b.make = LIB.seated(b.raw, SEATS[b.id]); });
  if (node) module.exports = IDEAS;
})(this);

/* Five builds. Motorbike and grabber are variations on builds in BRIO's 34589 booklet. make(t) returns every placed piece for a position t (0 to 1) of the moving parts.
   A placement: {t: type, p: [x,y,z] mm, o: where the piece's own z axis points, a: turn about world z in degrees,
   s: step number, f: the direction it arrives from}. Pieces always come back in the same order. */
(function (root) {
  const node = typeof module !== 'undefined', LIB = node ? require('./lib.js') : root.LIB, KIT = node ? require('./parts.js') : root.KIT, { R, cos, sin, lerp, ease, at, ang, meet, list } = LIB;
  const { pair: [IN, OUT], one: [ONE0, ONE1] } = KIT.BUCKET;   /* the bucket: two outer plates and one near the middle, distances from its centre */

  /* ---------- Motorbike ---------- */
  function motorbike(t) {
    /* The frame is bolted: both strips lie flat on the thick block, and each wheel plugs through its strip into a slim block that is bolted on behind,
       so the plug sits in 10 mm of wood. The rear wheel hangs on the right strip, the front wheel on the left one. */
    const P = list(), roll = -t * 720, zs = 17.4, zo = 19.85, zk = 27.25, ze = 34.65;   /* strip, its outer face, the wheel block, its outer face */
    P.step(1);
    P('b2t', [96, 0, 0], [0, 0, 0]);
    for (const x of [96, 128]) P('pin', [x, 16, 0], [0, 40, 0], { o: 'y' });
    P('round', [96, 32, 0], [0, 80, 0]);
    P('cube', [128, 32, 0], [0, 80, 0]);
    P.step(2);
    P('pin', [144, 32, 0], [40, 0, 0], { o: 'x' });
    P('pink', [152, 32, 0], [80, 0, 0], { o: '-x' });
    P.step(3);                                                   /* the wheel is listed first, so the strip is seen sliding onto its plug */
    P('wheelL', [0, 0, 1.75], [0, 0, 50], { a: roll });
    P('w7', [0, 0, zs], [0, 0, 70]);
    P('b3', [0, 0, zk], [0, 0, 100]);
    P.bolt('boltM', [64, 0], ze, 14.95);
    P.step(4);
    P('wheelL', [192, 0, -1.75], [0, 0, -50], { o: '-z', a: roll });
    P('w7', [0, 0, -zs], [0, 0, -70]);
    P('b3', [128, 0, -zk], [0, 0, -100]);
    P.step(5);
    P.bolt('boltL', [96, 0], -zo, zo);
    P.rod('rodS', [128, 0], -ze, zo);
    P.step(6);
    for (const s of [1, -1]) P('crank', [128, 32, 15.2 * s], [0, 0, 70 * s], { a: 128, o: s > 0 ? 'z' : '-z' });
    P.bolt('boltL', [128, 32], 19.8, -19.8);
    return { parts: P.out };
  }

  /* ---------- Grabber: scissor arms, half length 64; each jaw arm runs between the two outer plates of a bucket and along its middle plate ---------- */
  function grabber(t) {
    const P = list(), th = lerp(63, 34.4, t), a = 64, c = cos(th), s = sin(th), T = 5, kind = ['red5', 'w5', 'w5', 'w6'], cx = k => 2 * a * c * k;
    const arm = (k, up, f) => P(kind[k], [cx(k) - a * c, (up ? -1 : 1) * a * s, up ? 3 : -3], f, { a: up ? th : -th });
    const cross = k => P.bolt('boltM', [cx(k), 0], -5.5, 5.5);
    const joint = k => { for (const q of [1, -1]) P('pin', [cx(k) + a * c, q * a * s, 0], [0, 0, 50]); };
    for (let k = 1; k <= 2; k++) {
      P.step(k);
      arm(k, 0, [0, 0, -40]); arm(k, 1, [0, 0, 60]); cross(k);
      if (k === 2) joint(1);
    }
    P.step(3);
    arm(3, 0, [60, 0, -30]); arm(3, 1, [60, 0, 50]); cross(3); joint(2);
    P.step(4);
    for (const up of [1, 0]) {
      const g = up ? th : -th, o = [cx(3) - a * c, (up ? -1 : 1) * a * s], h6 = at(o, 160, g), h5 = at(o, 128, g), sg = up ? -1 : 1, zb = (up ? 3 : -3) - sg * (ONE1 + T / 2), Z = l => zb + sg * l, O = up ? '-z' : 'z', N = up ? 'z' : '-z';
      P('bucket', [...h6, zb], [70 * cos(g), 70 * sin(g), 0], up ? { a: th - 90, o: '-z' } : { a: 90 - th });
      for (const l of [ONE1 - 2.5, ONE1 - 7, ONE1 + T + 2.5]) P('ring', [...h6, Z(l)], [0, 40 * (up ? 1 : -1), 0]);
      P('blue', [...h6, Z(OUT)], [0, 0, 90 * sg], { o: N });
      P('boltS', [...h5, Z(ONE1 + T)], [0, 0, 50 * sg], { o: N }); P('nut', [...h5, Z(ONE0)], [0, 0, -50 * sg], { o: N });
    }
    P.step(5);
    arm(0, 0, [-60, 0, -30]); arm(0, 1, [-60, 0, 50]); cross(0); joint(0);
    P.step(6);
    for (const up of [1, 0]) {
      const o = [cx(0) - a * c, (up ? -1 : 1) * a * s], z0 = up ? 5.5 : -.5;
      P('boltL', [o[0], o[1], z0 - 5], [0, 0, -50]);
      P('tube', [o[0], o[1], z0 + 15.3], [0, 0, 60]);
      P('nut', [o[0], o[1], z0 + 30.6], [0, 0, 90]);
    }
    return { parts: P.out, lay: true };
  }

  /* ---------- Crane ---------- */
  function crane(t) {
    const P = list(), ph = 180 - Math.acos((9 + 9 - 25) / 18) / R, piv = [128, 0], B = n => at(piv, 32 * n, ph);
    const inside = (h, f) => { P('tube', [h[0], h[1], -2.5], f || [0, 50, 0]); P('ring', [h[0], h[1], 16], f || [0, 50, 0]); };
    P.step(1);
    const w = B(5), wind = 60 + t * 360 * 112 / (2 * Math.PI * 16);   /* the string lies 16 mm from the middle of the spool */
    P('w9', [128, 0, 21], [0, 0, 0], { a: ph });
    P('spool', [w[0], w[1], 0], [0, 0, -80], { a: wind });
    P('ring', [w[0], w[1], 26], [0, 0, 50]);
    P('crank', [w[0], w[1], 28.5], [0, 0, 70], { a: wind });
    P('nut', [w[0], w[1], 33], [0, 0, 110]);
    P.step(2);
    inside(B(8)); P('w9', [128, 0, -21], [0, 0, -80], { a: ph }); P.rod('rodS', B(8), -23.5, 23.5);
    P.step(3);
    for (const q of [1, -1]) P('w7', [0, 0, 26 * q], [0, 0, 70 * q]);
    inside(piv); P.rod('rodS', piv, -28.5, 28.5);
    P.step(4);
    const h3 = B(3), sa = ang([32, 0], h3);
    for (const q of [1, -1]) {
      P('ring', [h3[0], h3[1], 26 * q], [0, 0, 50 * q]);
      P('w6', [32, 0, 31 * q], [0, 0, 90 * q], { a: sa });
    }
    inside(h3, [-60, 0, 0]); P.rod('rodM', h3, -33.5, 33.5);
    P.step(5);
    inside([32, 0], [0, -50, 0]); for (const q of [1, -1]) P('ring', [32, 0, 21 * q], [0, -50, 0]);
    P.rod('rodM', [32, 0], -33.5, 33.5);
    P.step(6);
    for (const q of [1, -1]) {
      P('ring', [0, 0, 31 * q], [0, 0, 50 * q]);
      for (const x of [0, 192]) P('wheelS', [x, 0, (x ? 36.5 : 41.5) * q], [0, 0, 80 * q], { o: q > 0 ? '-z' : 'z' });
    }
    P.step(7);
    const top = B(8), hx = top[0] + 7, hy = lerp(38, 150, t);
    P('hook', [hx, hy, 0], [60, 0, 0], { hang: 1 });
    /* string: spool, up and over the red tube, down to the hook */
    const rope = [at(w, 16, ph + 90)];
    for (let g = ph + 90; g >= 0; g -= (ph + 90) / 8) rope.push(at(top, 7, g));
    rope.push([hx, hy + 9]);
    return { parts: P.out, rope: { pts: rope.map(p => [p[0], p[1], 0]), s: 7 } };
  }

  /* ---------- Digger ---------- */
  function digger(t) {
    /* where the bucket hinge goes, then the two arm angles that reach it (elbow up) */
    const P = list(), u = ease(t), piv = [96, 0], h = [lerp(224, 212, u), lerp(2, 120, u)], E = meet(piv, 128, h, 96), A = ang(piv, E), S = ang(E, h), C = lerp(-8, 14, u);
    P.step(1);
    P('b3', [0, 0, 0], [0, 0, 0], { o: 'y' });
    for (const x of [0, 32]) P('pin', [x, 8, 0], [0, 40, 0], { o: 'y' });
    P('b2t', [0, 24, 0], [0, 80, 0]);
    P.step(2);
    P('pin', [0, 40, 0], [0, 40, 0], { o: 'y' });
    P('round', [0, 56, 0], [0, 70, 0]);
    P('pin', [32, 40, 0], [0, 50, 0], { o: 'y' });
    P('pink', [32, 47, 0], [0, 80, 0], { o: '-y' });
    P('pin', [48, 24, 0], [50, 0, 0], { o: 'x' });
    P('ring', [50.5, 24, 0], [80, 0, 0], { o: 'x' });
    P.step(3);
    P('cube', [128, 0, 0], [70, 0, 0]);
    for (const q of [1, -1]) for (const x of [64, 128]) P('pin', [x, 0, 16 * q], [0, 0, 50 * q]);
    for (const q of [1, -1]) P('w6', [0, 0, 18.5 * q], [0, 0, 80 * q]);
    P.step(4);
    for (const q of [1, -1]) {
      P('ring', [160, 0, 23.5 * q], [0, 0, 60 * q]);
      for (const x of [0, 160]) P('wheelL', [x, 0, (x ? 38.5 : 33.5) * q], [0, 0, 90 * q], { o: q > 0 ? '-z' : 'z' });
    }
    P.step(5);
    for (const q of [1, -1]) P('w5', [96, 0, 23.5 * q], [0, 0, 80 * q], { a: A });
    P('tube', [96, 0, 0], [0, 50, 0]); P.rod('rodS', piv, -26, 26);
    P.step(6);
    for (const q of [1, -1]) P('w4', [E[0], E[1], 18.5 * q], [60, 30, 0], { a: S });
    P('tube', [E[0], E[1], 0], [0, 50, 0]); P.rod('rodS', E, -26, 26);
    P.step(7);
    P('bucket', [h[0], h[1], 0], [80, 0, 0], { a: C });
    P.rod('rodS', h, -21, 21);
    return { parts: P.out };
  }

  /* ---------- Gear machine: 27, 27, 9 and 27 teeth on one strip ---------- */
  function gears(t) {
    /* Nothing heavy hangs on a push-in pin: the two legs sit on the bolts of the first and the last gear, and a long threaded rod through each foot
       carries a block in front and a strip across the floor in front and behind, so the weight of the gears stands over its base. */
    const P = list(), g = t * 360, X = [32, 128, 192, 256], rot = [-g, g, -3 * g, g], panels = [64, 224], legs = [32, 256];
    const zb = -12.45, yf = -96, zA = -30.85, zE = 63.25;   /* back of the leg strips, height of the foot rods, the faces their end nuts press on */
    P.step(1);
    for (const x of panels) P('panelP', [x, -16, 0], [0, 0, 0]);
    P('pin', [96, 0, 8], [0, 0, 50]);
    P('w9', [0, 0, 10.8], [0, 0, 80]);
    P.bolt('boltM', [X[1], 0], 8.4, 13.3); P.bolt('boltL', [X[2], 0], -7.6, 13.3);
    P.step(2);
    for (const x of legs) { P('w4', [x, 0, zb + 2.45], [0, 0, -80], { a: -90 }); P.bolt('boltL', [x, 0], zb, 13.3); P('pin', [x, -32, zb - .6], [0, 0, -50], { bare: 1 }); }
    P.step(3);
    for (const x of legs) {
      P('w3', [x - 32, yf, zA + 2.45], [0, 0, -40]);
      for (const z of [-23.7, -19.2, -14.7]) P('ring', [x, yf, z], [0, 0, -40]);
      P('rodL', [x, yf, (zA + zE) / 2], [0, 0, -120]);
      P('nut', [x, yf, zA], [0, 0, -120], { o: '-z' });
    }
    P.step(4);
    for (const x of legs) {
      const boot = x === 32 ? 'cube' : 'round', d = KIT.PARTS[boot].d;
      P(boot, [x, yf, -7.55 + d / 2], [0, 0, 90]);
      P('nut', [x, yf, -7.55 + d], [0, 0, 110]);
    }
    P.step(5);
    for (const x of legs) P('nut', [x, yf, zE - 4.9], [0, 0, 60], { o: '-z' });
    P('w9', [0, yf, zE - 2.45], [0, 0, 80]);
    for (const x of legs) P('nut', [x, yf, zE], [0, 0, 100]);
    P.step(6);
    X.forEach((x, i) => P(i === 2 ? 'gearS' : 'gearL', [x, 0, 24], [0, 0, 80], { a: rot[i] }));
    P.step(7);
    X.forEach(x => P('nut', [x, 0, 31.2], [0, 0, 70]));
    P.step(8);
    const on = (i, k) => at([X[i], 0], 32, 40 + 90 * k + rot[i]);   /* the holes of the large gear */
    let q = on(0, 0);
    P('pin', [q[0], q[1], 31.6], [0, 0, 50]);
    P('tube', [q[0], q[1], 47.5], [0, 0, 80], { a: rot[0] });
    for (let k = 0; k < 4; k++) { q = on(1, k); P('pin', [q[0], q[1], 31.6], [0, 0, 50]); P('ring', [q[0], q[1], 34.5], [0, 0, 80]); }
    for (const k of [0, 2]) { q = on(3, k); P('pin', [q[0], q[1], 31.6], [0, 0, 50]); P('pink', [q[0], q[1], 39.5], [0, 0, 80], { o: '-z' }); }
    return { parts: P.out };
  }

  const BUILDS = [
    {
      id: 'motorbike', level: 'medium', does: 'rolls', name: 'Motorbike', field: '#1fb0bd', ink: '#04262b', make: motorbike, view: [28, 14], move: 'Ride', loop: 1, sec: 4, rest: 0, tools: 'Spanner, pliers',
      blurb: 'A motorcycle with two big wheels in a long wooden frame, crank handlebars and a pink headlight.',
      tip: 'It stands on its two wide tyres. Push it along with one hand on the seat.',
      steps: [
        ['Stack the body', 'Push two pins into the top of the thick 2-hole block. Press the round-top block onto one and the cube onto the other. The cube is the front.'],
        ['Add the headlight', 'Push a pin into the front of the cube and press a pink lamp onto it, open side first.'],
        ['Rear wheel', 'Snap a large wheel into hole 1 of a 7-hole strip. On the other side of the strip, lay a slim 3-hole block over holes 1 to 3, so that the end of the plug goes into its first hole. Push a medium bolt through the third hole of the block and the strip and tighten a nut on the wheel side.'],
        ['Front wheel', 'Snap the second wheel into hole 7 of the other 7-hole strip. On the other side of the strip, lay the second slim block over holes 5 to 7, with the end of the plug in its last hole.'],
        ['Bolt the frame', 'Hold the two strips against the sides of the thick block, wheels on the inside, one at the rear and one at the front, with holes 4 and 5 on the two holes of the block. Push a long bolt through both strips and the rear hole of the block. Push a short threaded rod through the slim block at the front, both strips and the front hole of the block. Tighten a nut on each end.'],
        ['Handlebars', 'Push a long bolt through the hub of a crank, the cube from side to side and the hub of a second crank. Point both handles out and back, and tighten a nut.']
      ]
    },
    {
      id: 'grabber', level: 'hard', does: 'grabs', name: 'Grabber', field: '#ff8fb8', ink: '#3b0a1f', make: grabber, view: [-38, 46], move: 'Squeeze', loop: 0, sec: 1.6, hold: true, rest: .45, tools: 'Screwdriver, spanner, pliers',
      blurb: 'Squeeze the red handles and the arm shoots out while the two buckets snap shut.',
      steps: [
        ['First cross', 'Lay two 5-hole strips across each other. Put a medium bolt through both middle holes and add a nut. Leave it loose enough to turn.'],
        ['Second cross', 'Make another cross in the same way. Join its two ends to the first cross with pins.'],
        ['Jaw arms', 'Cross two 6-hole strips at their third holes with a medium bolt and a nut. Pin their short ends to the second cross.'],
        ['Buckets', 'Hold the end of a jaw arm against the plate near the middle of a bucket, with the open side facing the other arm. Put a short bolt through this plate and the last hole but one of the arm and add a nut. Push a blue pin through both outer plates and the last hole of the arm. Two orange rings fill the gap on one side of the arm and one ring on the other. Do the same with the second bucket.'],
        ['Handles', 'Cross two red strips at the middle with the last medium bolt and a nut. Pin them to the free end of the first cross.'],
        ['Grips', 'Put a long bolt through the end hole of each red strip, slide on a red tube and close it with a nut.']
      ]
    },
    {
      id: 'crane', level: 'hard', does: 'lifts and rolls', name: 'Crane', field: '#84cff5', ink: '#07293d', make: crane, view: [-30, 12], move: 'Wind', loop: 0, sec: 3, rest: .35, tools: 'Spanner, pliers',
      blurb: 'A rolling crane. Turn the green crank and the string lifts the hook.',
      tip: 'Best on a smooth floor or a table.',
      steps: [
        ['Fit the winch', 'Push the shaft of the string spool through hole 6 of a 9-hole strip, counted from the bottom. Slide on an orange ring and a crank, then lock the crank with a nut.'],
        ['Make the mast', 'Lay the second 9-hole strip on the other side of the spool. Join the top holes with a short threaded rod and a nut on each end. A red tube and an orange ring go between the strips.'],
        ['Add the base', 'Place the two 7-hole strips outside the mast. Join all four at base hole 5 and mast hole 1 with a short rod and two nuts, with a red tube and a ring in the middle again.'],
        ['Add the stays', 'Put a 6-hole strip on each side at mast hole 4, with an orange ring behind it. Join them with a medium rod and two nuts, with a red tube and a ring in the middle.'],
        ['Lock the stays', 'Bring the lower ends of the stays to base hole 2. Join them with a medium rod and two nuts. Here a red tube and three orange rings fill the middle.'],
        ['Wheels', 'Snap a small wheel into each end hole of the base, from the outside. Put an orange ring behind each back wheel first, so that it clears the stay.'],
        ['String and hook', 'Lead the string up over the red tube at the top of the mast and tie the hook to its end.']
      ]
    },
    {
      id: 'digger', level: 'hard', does: 'digs and rolls', name: 'Digger', field: '#4c93f2', ink: '#01142e', make: digger, view: [32, 14], move: 'Dig', loop: 0, sec: 2.4, rest: .3, tools: 'Spanner, pliers',
      blurb: 'A wheel loader on four big wheels. The two-part arm scoops low and lifts high.',
      steps: [
        ['Body and cab', 'Lay a slim 3-hole block flat. Push two pins into the top, at holes 1 and 2, and press the thick 2-hole block onto them.'],
        ['Roof and lights', 'Pin the round-top block on top at the back and a pink lamp in front of it, open side down. Pin an orange ring to the front as a headlamp.'],
        ['Side strips', 'Push a pin into each side of the slim block at hole 3 and into each side of the cube. Press the 6-hole strips onto them. The cube goes at hole 5.'],
        ['Wheels', 'Snap the four large wheels through the end holes of the strips. Put an orange ring behind each front wheel, so that the arm can pass.'],
        ['Lower arm', 'Fix two 5-hole strips outside the side strips at hole 4 with a short rod, a red tube and two nuts. Tighten until the arm stays where you put it.'],
        ['Upper arm', 'Place two 4-hole strips inside the top of the lower arm. Join them with a short rod, a red tube and two nuts.'],
        ['Bucket', 'Hold the bucket between the ends of the upper arm. Push a short rod through both strips and the two outer plates of the bucket and add a nut on each end. Tighten until the bucket keeps its angle.']
      ]
    },
    {
      id: 'gears', level: 'hard', does: 'turns', name: 'Gear machine', field: '#f4584e', ink: '#2a0302', make: gears, view: [-24, 10], move: 'Turn', loop: 1, sec: 7, rest: 0, tools: 'Screwdriver, spanner, pliers',
      blurb: 'One handle turns four gears. The small green gear spins three times as fast.',
      tip: 'Tighten the nuts on the feet well: they keep the legs upright.',
      steps: [
        ['The rail', 'Lay the two white panels side by side, flat side up. Lay a 9-hole strip across their top rows, with holes 2 to 4 on the first panel and holes 7 to 9 on the second, and pin hole 4 to the panel. From the back, push a long bolt through the panel and hole 7, and a medium bolt through hole 5, which lies between the panels. Tighten a nut on each.'],
        ['Two legs', 'Hold a 4-hole strip against the back of each panel, pointing down, with its first hole behind hole 2 and behind hole 9 of the long strip. Push a long bolt through each leg, the panel and the long strip from behind and tighten a nut in front. Then push a pin through the second hole of each leg into the panel.'],
        ['Back skids', 'Screw a nut onto one end of each long threaded rod, level with the end. Slide on a 3-hole strip at its middle hole and three orange rings. Push each rod through the last hole of a leg from behind, with the short strip lying along the floor.'],
        ['Feet', 'From the front, slide the cube onto one rod and the round-top block onto the other, round side up. Add a nut to each and tighten it well, so that the leg is squeezed between the rings and the block.'],
        ['Front skid', 'Screw one more nut onto each rod, about a finger from the end. Slide the second 9-hole strip over both rods, at holes 2 and 9, and lock it with a nut on each. Stand the machine up: it rests on its two blocks and on the strips in front and behind.'],
        ['The gears', 'Slide a large gear onto holes 2, 5 and 9 and a small gear onto hole 7, flat side to the front. Line up the teeth as you go.'],
        ['Hold the gears', 'Add a nut in front of each gear. Leave a small gap so that the gears turn freely.'],
        ['Handle and lights', 'Pin a red tube to an outer hole of the first gear as the handle. Pin four orange rings to the second gear and two pink lamps to the last one, open side first.']
      ]
    }
  ];

  const api = { BUILDS };
  if (typeof module !== 'undefined') module.exports = api; else root.IDEAS = api;
})(this);

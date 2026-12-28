/* The picture as a scene for Blender: one Python file that holds the bones, the muscles, the forces, the camera and the light.
   Places, activations and colours are the same as on the page; only the light is calculated much more finely. */
import { mulS, add } from "./osim.js";
import { base, sideOf, muscleName } from "./names.js";
import { colourOf, workOf, thickOf, shades, fan, crossing } from "./stage.js";
import { Notes, PT, valueAt, fmt } from "./marks.js";
import { SCRIPT } from "./blender-script.js";
import { zipped } from "./save.js";
const WORD = { r: "right", l: "left" };
const LIGHT = {
  /* own: how much of its colour a muscle shows without any light; deep: how much light is left between two muscles */
  black: { own: 0.62, key: 4.6, sky: 0.15, bones: 1, deep: 0.12, gloss: 0.32 },
  white: { own: 0.8, key: 2.9, sky: 0.62, bones: 0.88, deep: 0.36, gloss: 0.12 },
  line: { own: 1, key: 1, sky: 1, bones: 1, deep: 1, gloss: 0 },
};
/* numbers of one kind, one after the other in one block */
class Block {
  constructor() {
    this.parts = [];
    this.n = 0;
    this.list = {};
  }
  put(name, a) {
    const pad = (8 - (this.n % 8)) % 8;
    if (pad) {
      this.parts.push(new Uint8Array(pad));
      this.n += pad;
    }
    const kind = { Float32Array: "<f4", Uint32Array: "<u4", Uint16Array: "<u2", Int16Array: "<i2", Uint8Array: "|u1" }[
      a.constructor.name
    ];
    this.list[name] = [kind, this.n, a.length];
    this.parts.push(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
    this.n += a.byteLength;
  }
}
/* places as whole numbers: steps of a sixty-five-thousandth of the room that the scene takes (far below 0.1 mm) */
const squeeze = (v, lo, step) => {
  const o = new Uint16Array(v.length);
  for (let i = 0; i < v.length; i += 3) for (let c = 0; c < 3; c++) o[i + c] = Math.round((v[i + c] - lo[c]) / step);
  return o;
};
/* the difference from one moment to the next needs much less room than the places themselves */
const change = (a, b) => {
  const o = new Uint16Array(a.length);
  for (let i = 0; i < a.length; i++) o[i] = (a[i] - b[i]) & 65535;
  return o;
};
/* times: the moments; film: null, or pictures per second and slow motion for a film */
export async function blend(
  D,
  o,
  L,
  lay,
  { film = null, title, words, px = 3840, width, fonts = {}, name = "kinefigure", bare = false, tick } = {},
) {
  const B = new Block(),
    body = D.body,
    Ms = D.model.muscles,
    mus = o.muscles && Ms.length > 0,
    times = film ? film.times : lay.times,
    poses = times.map((t) => D.pose(t)),
    shift = film ? times.map(() => [0, 0, 0]) : lay.shifts || times.map(() => [0, 0, 0]),
    colours = colourOf(D, o, L),
    valued = shades(D, o),
    works = workOf(D, o),
    /* the plain value as a share of the end of the scale, also above 1; NaN for a muscle that has none at this moment */
    values = (t) => (m) => {
      const c = valued && valued.A.map[m.n];
      return c ? valueAt(valued.A.T, c, t) / valued.max : NaN;
    };
  /* the room that everything takes */
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (const P of poses)
    for (let c = 0; c < 3; c++) {
      lo[c] = Math.min(lo[c], P.lo[c] - 0.3);
      hi[c] = Math.max(hi[c], P.hi[c] + 0.3);
    }
  const step = Math.max(...[0, 1, 2].map((c) => hi[c] - lo[c])) / 65000;
  /* bones: each shape once, and the place of every body at every moment */
  const bones = [];
  body.visible().forEach((p, i) => {
    B.put("bv" + i, p.v);
    B.put("bf" + i, Uint32Array.from(p.f));
    bones.push({ name: (p.name || "bone").replace(/\.\w+$/, ""), body: body.names[p.body], b: p.body, tone: p.tone ?? 1 });
  });
  const M = new Float32Array(times.length * body.names.length * 12);
  poses.forEach((P, i) => M.set(P.mats, i * body.names.length * 12));
  B.put("place", M);
  /* muscles: every one is its own object with the name and the activation from the model */
  const muscles = [],
    /* after the muscles come the tendons that several muscles share */
    shared = (body.flesh && !o.plain && body.flesh.tendons) || [],
    count = Ms.length + shared.length,
    act = new Float32Array(times.length * count);
  if (mus) {
    let split = null,
      before = null;
    for (let i = 0; i < times.length; i++) {
      const P = poses[i],
        w = works(times[i]),
        marks = values(times[i]),
        S = body.solids(P, {
          size: thickOf(o),
          colour: colours(times[i]),
          act: w,
          tendon: L.ten,
          line: 0.0022,
          plain: !!o.plain,
          fine: 1,
          rings: L.id === "line",
          show: o.only && o.only.length ? (m) => o.only.includes(base(m.n)) : undefined,
        }),
        n = S.who.length;
      if (!split) {
        const own = Array.from({ length: count }, () => []),
          at = new Uint32Array(n),
          face = own.map(() => []);
        for (let v = 0; v < n; v++) {
          const m = S.who[v] - 1;
          at[v] = own[m].length;
          own[m].push(v);
        }
        for (let f = 0; f < S.i.length; f += 3) {
          const [a, b, c] = [S.i[f], S.i[f + 1], S.i[f + 2]];
          face[S.who[a] - 1].push(at[a], at[b], at[c]);
        }
        split = own;
        const A = S.a;
        own.forEach((l, m) => {
          if (!l.length) return;
          const s = muscles.length,
            fib = new Float32Array(l.length * 3),
            belly = new Uint8Array(l.length);
          l.forEach((v, j) => {
            const q = 18 * v,
              turn = A[q + 13],
              /* feathered muscles are the same on both sides of their middle line */
              x = turn < 0 && L.id !== "line" ? Math.abs(A[q + 10]) : A[q + 10],
              y = turn < 0 && L.id === "line" ? Math.abs(A[q + 11]) : A[q + 11],
              w = A[q + 12] * Math.abs(turn);
            fib[3 * j] = Math.cos(w) * x - Math.sin(w) * y;
            fib[3 * j + 1] = Math.sin(w) * x + Math.cos(w) * y;
            fib[3 * j + 2] = A[q + 12];
            belly[j] = Math.round(255 * A[q + 9]);
          });
          B.put("mf" + s, Uint32Array.from(face[m]));
          B.put("mg" + s, fib);
          B.put("mb" + s, belly);
          const ten = shared[m - Ms.length],
            sd = ten ? ten.side : sideOf(Ms[m].n);
          muscles.push({
            m,
            name: (ten ? ten.name : muscleName(base(Ms[m].n))) + (WORD[sd] ? ", " + WORD[sd] : ""),
            opensim: ten ? "" : Ms[m].n,
            n: l.length,
            /* engraved look: how many lines go around the muscle in its thick part */
            lines: L.id === "line" ? 4 * Math.max(2, Math.round(around(A, l) / ((4 * (lay.hatch || 1.15)) / lay.mm))) : 0,
            grey: !ten && (!valued || !valued.A.map[Ms[m].n] || !!(o.only && o.only.length && !o.only.includes(base(Ms[m].n)))),
          });
        });
      }
      const all = new Float32Array(muscles.reduce((s, x) => s + x.n, 0) * 3);
      let q = 0;
      for (const x of muscles)
        for (const v of split[x.m]) {
          all[q++] = S.a[18 * v];
          all[q++] = S.a[18 * v + 1];
          all[q++] = S.a[18 * v + 2];
        }
      const now = squeeze(all, lo, step);
      B.put("mv" + i, before ? change(now, before) : now);
      before = now;
      Ms.forEach((m, j) => (act[i * count + j] = marks(m)));
      if (tick && (await tick((0.8 * (i + 1)) / times.length)) === false) return null;
    }
  }
  B.put("act", act);
  /* the ground force of every pose, and the lines between the poses */
  const kF = o.fl / D.maxForce(),
    main = lay.main,
    force =
      o.lines && D.force
        ? times.map((t) =>
            D.forcesAt(t)
              /* as on the page: a force too small for an arrow gets none */
              .filter((f) => Math.hypot(...f.F) * kF * lay.mm > (lay.k === "plate" ? 4 : 1.8))
              .map((f) => ({ p: f.P, q: add(f.P, mulS(f.F, kF)), s: f.s === main || !f.s ? 0 : 1 })),
          )
        : null,
    lines = [];
  if (!film && lay.k === "plate" && lay.times.length > 1 && o.lines && D.force) {
    const N = { line: (p, q) => lines.push({ p, w: q.w, s: q.c === L.force ? 0 : 1 }) };
    fan(N, D, o, L, lay.lab, kF, main);
  }
  /* letters, scales and rulers of the page */
  const N = new Notes(L.bg, width);
  if (!lay.cam.persp && !bare) {
    const tips = lay.tips;
    N.back = true;
    lay.under(N);
    N.back = false;
    /* the line through the tips of the force lies in front of bones and resting muscles, as on the page */
    if (tips) lay.tips = tips;
  }
  if (!bare) lay.over(N);
  else if (lay.tips && lay.act) crossing(N, lay.tips, lay.act);
  /* of a figure only the row of poses is a scene, not the curves below */
  const c = lay.cam,
    tall = lay.rowH || lay.H,
    low = (q) => (q.k === "text" ? q.y : Math.max(...q.p.map((v) => v[1]))),
    items = lay.rowH ? N.items.filter((q) => low(q) <= tall) : N.items,
    head = {
      version: 1,
      title,
      words,
      film: film ? { fps: film.fps, every: ((D.range[1] - D.range[0]) * film.slow * film.fps) / (times.length - 1) } : null,
      cameras: film ? film.cams.map((c) => ({ eye: c.eye, x: c.V.x, y: c.V.y, z: c.V.z })) : null,
      page: { W: lay.W, H: tall, items },
      fonts,
      pt: PT / lay.mm,
      /* half the width of a force arrow, as on the page */
      arrow: ((lay.k === "plate" || lay.k === "figure" ? 1.7 : 2.4) * PT) / 2 / lay.mm,
      look: {
        id: L.id,
        bg: L.bg,
        ink: L.ink,
        soft: L.soft,
        bone: L.bone,
        bone2: L.bone2 || L.bone,
        bare: L.uTone,
        tendon: L.tendon,
        neutral: L.clay,
        line: L.line,
        force: [L.force, L.force2],
        thin: [N.tint(L.force, 0.6), N.tint(L.force2, 0.6)],
        /* how much of a muscle's colour shines by itself, the lamps, the width of the dark edge and of the engraved lines (m) */
        ...LIGHT[L.id],
        edge: L.id === "black" ? 0 : (L.hull * PT * 1.5) / lay.mm,
        hatch: (lay.hatch || 1.15) / lay.mm,
        scale: [...Array(32)].map((_, i) => L.sc.css(i / 31)),
      },
      px: [px, Math.round((px * tall) / lay.W)],
      camera: { eye: c.eye, x: c.V.x, y: c.V.y, z: c.V.z, h: c.h, aspect: c.aspect, persp: c.persp || 0, dist: c.D },
      floor: D.floor,
      middle: poses[poses.length >> 1].centre,
      flat: !lay.ground,
      room: { lo, step },
      times,
      labels: times.map((t) => (t - D.range[0]).toFixed(2)),
      shift,
      bodies: body.names,
      bones,
      muscles,
      all: count,
      by: valued ? valued.t : "",
      unit: valued && valued.force ? "N" : "",
      top: valued && valued.force ? fmt(valued.max) + " N" : "1",
      /* what a value of 1 stands for: activation 1, or this force in N */
      full: valued ? valued.max : 1,
      force,
      lines,
      model: D.model.name,
      arrays: B.list,
      size: B.n,
    };
  const raw = new Blob(B.parts),
    zip = new Uint8Array(await new Response(raw.stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const J = new TextEncoder().encode(JSON.stringify(head)),
    data = name + ".kinefigure",
    script = SCRIPT.replaceAll("%%DATA%%", data).replace("%%TITLE%%", String(title).replace(/["\\\n]/g, " ")),
    help = script
      .slice(script.indexOf("How to use it"), script.indexOf("What is in it"))
      .trim()
      .replace("this program", name + ".py")
      .replaceAll("this program", "the program");
  return zipped(name + "_blender", {
    [name + ".py"]: script,
    [data]: new Blob([J.length + "\n", J, zip]),
    "READ ME.txt": `${title}\n\nA scene for Blender, made with KineFigure from OpenSim files.\n\n${help}\n\nText for the caption\n\n${words}\n`,
  });
}
/* the way around a muscle in its middle, in metres */
function around(A, l) {
  let lo = Infinity,
    hi = -Infinity;
  for (const v of l) {
    lo = Math.min(lo, A[18 * v + 12]);
    hi = Math.max(hi, A[18 * v + 12]);
  }
  const m = l.filter((v) => Math.abs(A[18 * v + 12] - (lo + hi) / 2) < (hi - lo) * 0.08);
  if (m.length < 3) return 0.05;
  const c = [0, 1, 2].map((k) => m.reduce((s, v) => s + A[18 * v + k], 0) / m.length);
  return (
    (2 * Math.PI * m.reduce((s, v) => s + Math.hypot(A[18 * v] - c[0], A[18 * v + 1] - c[1], A[18 * v + 2] - c[2]), 0)) / m.length
  );
}
/* the moments of a film: every recorded frame, and not more than 150 */
export function filmTimes(D) {
  const [a, b] = D.range,
    T = D.motion.T,
    own = (T.t[T.n - 1] - T.t[0]) / Math.max(1, T.n - 1),
    step = Math.max(own, (b - a) / 150),
    n = Math.max(2, Math.round((b - a) / step) + 1);
  return { times: [...Array(n)].map((_, i) => a + ((b - a) * i) / (n - 1)), step: (b - a) / (n - 1) };
}

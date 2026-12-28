/* Muscles in their anatomical shape. An atlas of the human body (BodyParts3D, CC BY 4.0) is fitted once to the bones of the
   model in its neutral pose. After that every muscle is carried by the model's own path and by the bones next to it.
   Which muscle is where, how long it is and how active it is comes from the model; only the shape comes from the atlas. */
import { place, values, musclePath, dist, xp, add, mulS } from "./osim.js";
import { base, sideOf } from "./names.js";

/* atlas muscle: names of its lines in common OpenSim models, how its fibres run, where it is tendon */
const WHO = {
  gluteus_maximus: [/^(glmax|glut_?max|gmax)\D?\d*$/i, "sheet"],
  gluteus_medius: [/^(glmed|glut_?med|gmed)\D?\d*$/i, "sheet"],
  gluteus_minimus: [/^(glmin|glut_?min|gmin)\D?\d*$/i, "sheet"],
  tensor_fasciae_latae: [/^tfl$/i, "even"],
  sartorius: [/^sar(t(orius)?)?$/i, "even"],
  gracilis: [/^gra(c(ilis)?)?$/i, "even"],
  adductor_longus: [/^add_?long(us)?$/i, "even"],
  adductor_brevis: [/^add_?brev(is)?$/i, "even"],
  adductor_magnus: [/^add_?mag\w*$/i, "sheet"],
  pectineus: [/^pect(ineus)?$/i, "even"],
  iliacus: [/^(iliacus|iliopsoas)$/i, "even"],
  psoas: [/^(psoas|iliopsoas)$/i, "even"],
  piriformis: [/^(piri|peri)(formis)?$/i, "even"],
  quadratus_femoris: [/^quad_?fem$/i, "even"],
  rectus_femoris: [/^(rec_?fem|rect_?fem|rf)$/i, "two"],
  vastus_lateralis: [/^(vas_?lat|vasti)$/i, "one"],
  vastus_medialis: [/^(vas_?med|vasti)$/i, "one"],
  vastus_intermedius: [/^(vas_?int|vasti)$/i, "one"],
  biceps_femoris_long: [/^(bflh\d*|bi_?fem_?lh|hamstrings)$/i, "one"],
  biceps_femoris_short: [/^(bfsh|bi_?fem_?sh)$/i, "one"],
  semitendinosus: [/^(semi_?ten\w*|hamstrings)$/i, "even"],
  semimembranosus: [/^(semi_?mem\w*|hamstrings)$/i, "one"],
  gastrocnemius_medial: [/^(gas_?med|med_?gas|gastroc)$/i, "one"],
  gastrocnemius_lateral: [/^(gas_?lat|lat_?gas|gastroc)$/i, "one"],
  soleus: [/^soleus$/i, "two"],
  calcaneal_tendon: [/^soleus$/i, "tendon"],
  tibialis_anterior: [/^tib_?ant$/i, "two"],
  tibialis_posterior: [/^tib_?post$/i, "two"],
  extensor_digitorum_longus: [/^(edl|ext_?dig)$/i, "one"],
  extensor_hallucis_longus: [/^(ehl|ext_?hal)$/i, "one"],
  flexor_digitorum_longus: [/^(fdl|flex_?dig)$/i, "one"],
  flexor_hallucis_longus: [/^(fhl|flex_?hal)$/i, "two"],
  fibularis_longus: [/^per_?long$/i, "one"],
  fibularis_brevis: [/^per_?brev$/i, "one"],
  fibularis_tertius: [/^per_?tert$/i, "one"],
};
/* the parts of the quadriceps, which share one tendon below the kneecap */
const QUAD = /^(vastus|rectus_femoris)/;
/* The gluteus maximus is held half by the bones: in deep hip flexion the lines of the models run far behind the pelvis, on wrapping surfaces that are there for the moment
   arms. u: place along the line, from 0 to 1 */
const step = (a, b, u) => {
    const x = Math.max(0, Math.min(1, (u - a) / (b - a)));
    return x * x * (3 - 2 * x);
  },
  STICK = {
    gluteus_maximus: (u) => 0.55 * step(0, 0.25, u) * (1 - step(0.8, 1, u)),
  };
/* slender muscles that must end where the model attaches them */
const SNUG = { sartorius: true, tensor_fasciae_latae: true };
/* ends that do not reach a bone, because they run into the tendon of another muscle or into the kneecap: 0 start, 1 end */
const LOOSE = {
  gastrocnemius_medial: 1,
  gastrocnemius_lateral: 1,
  soleus: 1,
  calcaneal_tendon: 0,
  rectus_femoris: 1,
  vastus_lateralis: 1,
  vastus_medialis: 1,
  vastus_intermedius: 1,
  tensor_fasciae_latae: 1,
};
/* tendons that belong to more than one muscle, or that are named on their own */
const SHARED = {
  calcaneal_tendon: { name: "Achilles tendon", of: "of soleus and gastrocnemius" },
  iliotibial_tract: { name: "Iliotibial tract", of: "here only a narrow band of it" },
  patella: { name: "Patellar tendon", of: "of the quadriceps" },
};
const BODY = {
    pelvis: /^pelvis$/i,
    femur: /^(femur|thigh)$/i,
    tibia: /^(tibia|shank)$/i,
    patella: /^patella$/i,
    talus: /^talus$/i,
    calcn: /^(calcn|calcaneus|foot)$/i,
    toes: /^toes?$/i,
    torso: /^(torso|trunk|thorax)$/i,
  },
  INSTEAD = { patella: "tibia", talus: "tibia", toes: "calcn", torso: "pelvis" };
export const N = 72;
/* what every point of the atlas has besides its shares of the bodies: flesh, and two places across the fibres */
const MORE = 3;
const bytes = (s, T) => {
  const b = atob(s),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new T(u.buffer);
};
/* the path at N even steps, with its corners rounded; the ends stay where they are. The line of the tensor fasciae latae has a sharp
   corner right inside the muscle when the hip is bent. A muscle bends in a wide curve, so this corner is rounded more. */
export const SOFT = (m) => (WHO.tensor_fasciae_latae[0].test(base(m.n)) ? 60 : 7);
export function smooth(P0, rounds = 7) {
  const cum = [0],
    pt = new Float64Array(N * 3);
  let L = 0;
  for (let i = 1; i < P0.length; i++) cum.push((L += dist(P0[i - 1], P0[i])));
  for (let i = 0, j = 0; i < N; i++) {
    const s = (L * i) / (N - 1);
    while (j < P0.length - 2 && cum[j + 1] < s) j++;
    const t = cum[j + 1] > cum[j] ? (s - cum[j]) / (cum[j + 1] - cum[j]) : 0;
    for (let c = 0; c < 3; c++) pt[3 * i + c] = P0[j][c] + t * (P0[j + 1][c] - P0[j][c]);
  }
  for (let r = 0; r < rounds; r++)
    for (let c = 0; c < 3; c++) {
      let a = pt[c];
      for (let i = 1; i < N - 1; i++) {
        const k = 3 * i + c,
          x = pt[k];
        pt[k] = (a + 2 * x + pt[k + 3]) / 4;
        a = x;
      }
    }
  return { pt, L };
}
/* a point of the lab in the coordinates of a body */
const inv = (X, p) => {
  const d = [0, 1, 2].map((k) => p[k] - X.p[k]);
  return [0, 1, 2].map((c) => X.R[c] * d[0] + X.R[3 + c] * d[1] + X.R[6 + c] * d[2]);
};
/* from a point next to a bone to the nearest place of its surface, and a little out of it again (in the coordinates of the bone) */
function toBone(parts, names, body, p, out) {
  let best = 0.02 ** 2,
    q = null;
  for (const x of parts)
    if (names[x.body] === body)
      for (let i = 0; i < x.v.length; i += 3) {
        const d = (x.v[i] - p[0]) ** 2 + (x.v[i + 1] - p[1]) ** 2 + (x.v[i + 2] - p[2]) ** 2;
        if (d < best) {
          best = d;
          q = [x.v[i], x.v[i + 1], x.v[i + 2]];
        }
      }
  if (!q) return [0, 0, 0];
  const v = [0, 1, 2].map((k) => q[k] - p[k]),
    l = Math.hypot(...v) || 1;
  return v.map((x) => x * Math.max(0, 1 - out / l));
}
/* the surface of a bone inside a box: places and outward directions, in the coordinates of the bone */
function skin(parts, names, body, lo, hi) {
  const p = [],
    n = [];
  for (const x of parts)
    if (names[x.body] === body)
      for (let i = 0; i < x.v.length; i += 3) {
        if ([0, 1, 2].some((c) => x.v[i + c] < lo[c] || x.v[i + c] > hi[c])) continue;
        const l = Math.hypot(x.n[i], x.n[i + 1], x.n[i + 2]) || 1;
        for (let c = 0; c < 3; c++) {
          p.push(x.v[i + c]);
          n.push(x.n[i + c] / l);
        }
      }
  return { p, n };
}
/* the place of this surface next to q: how far q stands out of it, and which way out is */
function above({ p, n }, q) {
  let b = Infinity,
    j = -1;
  for (let i = 0; i < p.length; i += 3) {
    const d = (p[i] - q[0]) ** 2 + (p[i + 1] - q[1]) ** 2 + (p[i + 2] - q[2]) ** 2;
    if (d < b) {
      b = d;
      j = i;
    }
  }
  const h = (q[0] - p[j]) * n[j] + (q[1] - p[j + 1]) * n[j + 1] + (q[2] - p[j + 2]) * n[j + 2];
  return { d: Math.sqrt(b), h, j };
}
export class Flesh {
  /* M: the model; parts: its bone shapes in body coordinates; atlas: data/muscles.json */
  constructor(M, names, parts, atlas, fine) {
    this.M = M;
    this.names = names;
    this.parts = parts;
    this.fine = !!fine;
    this.set = [];
    this.has = new Set();
    const q = {};
    for (const n in M.coords) q[n] = 0;
    const v = values(M, q),
      B = place(M, v),
      box = {};
    this.B0 = B;
    for (const p of parts) {
      const n = names[p.body];
      if (/torso|trunk|thorax/i.test(n) && !/spine/i.test(p.name || "")) continue;
      const b = (box[n] = box[n] || [
        [1e9, 1e9, 1e9],
        [-1e9, -1e9, -1e9],
      ]);
      for (let i = 0; i < p.v.length; i += 3)
        for (let k = 0; k < 3; k++) {
          b[0][k] = Math.min(b[0][k], p.v[i + k]);
          b[1][k] = Math.max(b[1][k], p.v[i + k]);
        }
    }
    const own = (k, side) =>
        Object.keys(M.bodies).find((n) => BODY[k].test(base(n)) && (sideOf(n) === side || !sideOf(n))) ||
        (INSTEAD[k] ? own(INSTEAD[k], side) : null),
      ways = new Map(),
      way = (i) => {
        if (!ways.has(i)) ways.set(i, smooth(musclePath(M.muscles[i], B, v).pts, SOFT(M.muscles[i])));
        return ways.get(i);
      };
    /* lines that end at the kneecap for their shape, and lines that carry the flat tendon below it */
    this.knee = new Map();
    this.strap = new Map();
    this.tendons = [];
    M.muscles.forEach((m, i) => {
      const l = m.pts.findIndex((p) => BODY.patella.test(base(p.body)));
      if (l > 0 && l < m.pts.length - 1) this.knee.set(i, m.pts[l]);
    });
    for (const side of ["r", "l"]) {
      const sg = side === "l" ? -1 : 1;
      let main = null;
      for (const k in atlas.muscles) {
        const lines = M.muscles
          .map((m, i) => i)
          .filter((i) => {
            const n = M.muscles[i].n;
            return sideOf(n) === side && WHO[k] && WHO[k][0].test(base(n));
          });
        if (!lines.length) continue;
        const A = atlas.muscles[k],
          bodies = A.b.map((b) => own(b, side));
        if (bodies.some((b) => !b)) continue;
        const quad = QUAD.test(k),
          x = this.bind(
            k,
            A,
            atlas.bodies,
            bodies,
            box,
            B,
            lines,
            lines.map(quad ? (i) => this.toKnee(i, B, v) || way(i) : way),
            sg,
            side,
          );
        this.set.push(x);
        lines.forEach((i) => this.has.add(i));
        if (SHARED[k]) {
          this.tendons.push({ ...SHARED[k], side });
          x.id = M.muscles.length + this.tendons.length;
        }
        if (quad && (!main || k === "rectus_femoris")) main = x;
      }
      this.tract(side, sg, parts, names, B, way, own);
      /* the tendon below the kneecap. Many models have no kneecap, like gait2392; they are drawn as they are, without this tendon. */
      const i = main ? main.lines[0] : -1,
        p = this.knee.get(i);
      if (p) {
        this.tendons.push({ ...SHARED.patella, side });
        const l = M.muscles[i].pts.map((q) => BODY.patella.test(base(q.body))).lastIndexOf(true);
        const shin = own("tibia", side),
          end = way(i).pt.slice(3 * N - 3);
        this.strap.set(i, {
          p: M.muscles[i].pts[l],
          shin,
          id: M.muscles.length + this.tendons.length,
          /* the model attaches it some millimetres in front of the drawn bone: how far its lower end has to move to lie on it */
          lay: toBone(parts, names, shin, inv(B[shin], end), 0.0012),
        });
      }
    }
  }
  /* The iliotibial tract, a narrow band of it: from inside the end of the tensor fasciae latae to the side of the shin. Its shape
     does not come from the atlas; in every pose it is laid tightly over the vastus lateralis and the side of the knee (see band). */
  tract(side, sg, parts, names, B, way, own) {
    const of = (k) => this.set.find((x) => x.k === k && x.side === side),
      T = of("tensor_fasciae_latae"),
      U = of("vastus_lateralis"),
      femur = own("femur", side),
      shin = own("tibia", side);
    if (!T || !U || !femur || !shin) return;
    const i = T.lines[0],
      tip = T.um.reduce((a, b) => Math.max(a, b), 0),
      pick = (a, b) => [...T.um.keys()].filter((v) => T.um[v] >= a && T.um[v] <= b),
      end = inv(B[shin], way(i).pt.slice(3 * N - 3)),
      knob = [],
      knee = inv(B[femur], B[shin].p);
    /* the outer side of the lower end of the thigh bone */
    for (const p of parts)
      if (names[p.body] === femur)
        for (let k = 0; k < p.v.length; k += 3)
          if (Math.abs(p.v[k + 1] - knee[1]) < 0.055 && (p.v[k + 2] - knee[2]) * sg > 0.012)
            knob.push(p.v[k], p.v[k + 1], p.v[k + 2]);
    /* the end of the muscle becomes flat and narrower, so that it runs into the band without a step */
    const last = pick(tip - 0.1, tip),
      M = [0, 1, 2].map((c) => last.reduce((q, v) => q + T.O[3 * v + c], 0) / last.length),
      flat = [0.4, 0, 0.78];
    for (const v of last) {
      const k = step(tip - 0.1, tip - 0.005, T.um[v]);
      for (let c = 0; c < 3; c++) {
        const d = k * flat[c] * (T.O[3 * v + c] - M[c]);
        T.O[3 * v + c] -= d;
        T.V[3 * v + c] -= d;
      }
    }
    T.N0 = null;
    /* what may lie under it: the outer side of the muscles of the thigh */
    const under = this.set
      .filter((x) => x.side === side && /^(vastus|rectus|biceps)/.test(x.k))
      .map((x) => {
        const N0 = outward(x),
          l = [];
        for (let v = 0; v < x.n; v++) if (N0[3 * v + 2] * sg > 0.1) l.push(v);
        return { m: x, l: Uint16Array.from(l) };
      });
    const from = pick(tip - 0.1, tip - 0.06),
      edge = pick(tip - 0.03, tip),
      x0 = pick(tip - 0.04, tip - 0.01).map((v) => T.O[3 * v] - M[0]);
    this.tendons.push({ ...SHARED.iliotibial_tract, side });
    this.strap.set(i, {
      band: true,
      T,
      under,
      w0: Math.max(0.0095, Math.min(0.016, (Math.max(...x0) - Math.min(...x0)) / 2)),
      femur,
      shin,
      id: this.M.muscles.length + this.tendons.length,
      from,
      edge,
      u1: tip,
      uf: from.reduce((q, v) => q + T.um[v], 0) / from.length,
      ue: edge.reduce((q, v) => q + T.um[v], 0) / edge.length,
      end: add(end, toBone(parts, names, shin, end, 0.0008)),
      knob: Float64Array.from(knob),
    });
  }
  /* writes this band into A from number o on: a taut strip between its two ends, which rests on whatever lies highest under it */
  band(A, S, o, B, s, rn, sn, tendon, keep) {
    const mean = (l, m) => {
        const c = [0, 0, 0];
        for (const v of l) for (let k = 0; k < 3; k++) c[k] += A[S * (m.at + v) + k] / l.length;
        return c;
      },
      a0 = mean(s.from, s.T),
      a1 = mean(s.edge, s.T),
      g = xp(B[s.shin], s.end),
      d = [0, 1, 2].map((k) => g[k] - a0[k]),
      L = Math.hypot(...d) || 1,
      e = d.map((x) => x / L),
      H = B[s.femur].p,
      K = B[s.shin].p,
      ax = [0, 1, 2].map((k) => K[k] - H[k]),
      /* outwards: from the middle of the thigh to the band */
      m = [0, 1, 2].map((k) => (a0[k] + g[k]) / 2 - H[k]),
      f = (m[0] * ax[0] + m[1] * ax[1] + m[2] * ax[2]) / (ax[0] ** 2 + ax[1] ** 2 + ax[2] ** 2 || 1),
      r0 = [0, 1, 2].map((k) => m[k] - f * ax[k]),
      re = r0[0] * e[0] + r0[1] * e[1] + r0[2] * e[2],
      r1 = [0, 1, 2].map((k) => r0[k] - re * e[k]),
      rl = Math.hypot(...r1) || 1,
      n = r1.map((x) => x / rl),
      b = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]],
      J = 26,
      wide = 0.0075,
      up = [0, 1, 2].map(() => new Float64Array(J).fill(-1)),
      /* a place of the surface under the band: how far along, how far aside, how high */
      see = (x, y, z) => {
        const px = x - a0[0],
          py = y - a0[1],
          pz = z - a0[2],
          u = ((px * e[0] + py * e[1] + pz * e[2]) / L) * (J - 1);
        if (u < -0.5 || u > J - 0.5) return;
        const c = px * b[0] + py * b[1] + pz * b[2];
        if (Math.abs(c) > 2.2 * wide) return;
        const h = px * n[0] + py * n[1] + pz * n[2],
          j = Math.round(u);
        for (let k = 0; k < 3; k++) if (Math.abs(c - (k - 1) * wide) < 1.1 * wide && h > up[k][j]) up[k][j] = h;
      };
    /* the last part of the muscle turns into the direction of the band; otherwise its tip would stick out beside it */
    const side = (a1[0] - a0[0]) * b[0] + (a1[1] - a0[1]) * b[1] + (a1[2] - a0[2]) * b[2],
      um = s.T.um;
    for (let v = 0; v < s.T.n; v++) {
      if (um[v] < s.u1 - 0.16) continue;
      const c = step(s.u1 - 0.16, s.u1 - 0.02, um[v]) * side * ((um[v] - s.uf) / (s.ue - s.uf)),
        q = S * (s.T.at + v);
      for (let k = 0; k < 3; k++) A[q + k] -= c * b[k];
    }
    for (const { m, l } of s.under)
      if (keep[m.lines[0]])
        for (const v of l) {
          const q = S * (m.at + v);
          see(A[q], A[q + 1], A[q + 2]);
        }
    const F = B[s.femur].R,
      fp = B[s.femur].p,
      kn = s.knob;
    for (let v = 0; v < kn.length; v += 3)
      see(
        F[0] * kn[v] + F[1] * kn[v + 1] + F[2] * kn[v + 2] + fp[0],
        F[3] * kn[v] + F[4] * kn[v + 1] + F[5] * kn[v + 2] + fp[1],
        F[6] * kn[v] + F[7] * kn[v + 1] + F[8] * kn[v + 2] + fp[2],
      );
    /* the tip of the muscle is where the band comes out */
    const tip = ((a1[0] - a0[0]) * e[0] + (a1[1] - a0[1]) * e[1] + (a1[2] - a0[2]) * e[2]) / L,
      out = (a1[0] - a0[0]) * n[0] + (a1[1] - a0[1]) * n[1] + (a1[2] - a0[2]) * n[2],
      at = (j) => j / (J - 1),
      P = [
        [0, 0],
        [Math.max(0.02, Math.min(0.3, tip)), out],
        [1, 0],
      ];
    for (let j = 1; j < J - 1; j++) if (Math.abs(at(j) - P[1][0]) > 0.01 && up[1][j] > -0.9) P.push([at(j), up[1][j] + 0.0014]);
    P.sort((p, q) => p[0] - q[0]);
    /* a taut string over these heights: only the points that it touches */
    const Q = [];
    for (const p of P) {
      while (Q.length > 1) {
        const [x, y] = Q[Q.length - 2],
          [u, v] = Q[Q.length - 1];
        if ((v - y) * (p[0] - x) <= (p[1] - y) * (u - x)) Q.pop();
        else break;
      }
      Q.push(p);
    }
    const line = (x) => {
        let j = 0;
        while (j < Q.length - 2 && Q[j + 1][0] < x) j++;
        const [u, v] = Q[j],
          [p, q] = Q[j + 1];
        return v + (q - v) * Math.max(0, Math.min(1, (x - u) / (p - u || 1)));
      },
      C = Float64Array.from({ length: rn }, (_, r) => line(r / (rn - 1))),
      /* how far the surface falls off towards the two edges */
      D = [0, 2].map((k) =>
        Float64Array.from({ length: rn }, (_, r) => {
          const j = Math.min(J - 1, Math.max(0, Math.round((r / (rn - 1)) * (J - 1))));
          return up[1][j] < -0.9 || up[k][j] < -0.9 ? 0.0012 : Math.max(0, Math.min(0.0045, up[1][j] - up[k][j]));
        }),
      );
    for (const l of [C, ...D])
      for (let q = 0; q < 4; q++) {
        let p = l[0];
        for (let r = 1; r < rn - 1; r++) {
          const x = l[r];
          l[r] = (p + 2 * x + l[r + 1]) / 4;
          p = x;
        }
      }
    for (let r = 0; r < rn; r++) {
      const x = r / (rn - 1),
        r2 = Math.min(rn - 1, r + 1),
        r3 = Math.max(0, r - 1),
        dh = (C[r2] - C[r3]) / (((r2 - r3) / (rn - 1)) * L),
        /* as wide as the end of the muscle, then narrower, and a little wider on the bone */
        w = s.w0 - (s.w0 - 0.0062) * step(tip, tip + 0.4, x) + 0.0018 * step(0.86, 1, x),
        t = 0.0009 * (r === 0 || r === rn - 1 ? 0.2 : 1),
        lo = D[0][r],
        hi = D[1][r];
      for (let k = 0; k <= sn; k++) {
        /* this way round, so that the outer side of the triangles looks outwards */
        const an = (-2 * Math.PI * k) / sn,
          ca = Math.cos(an),
          sa = Math.sin(an),
          c = w * ca,
          fall = (ca < 0 ? lo : hi) * ca * ca * (w / wide),
          slope = (-2 * (ca < 0 ? lo : hi) * ca) / wide,
          h = C[r] - fall + t * sa;
        let nx = 0,
          l = 0;
        const v = [0, 0, 0];
        for (let i = 0; i < 3; i++) {
          A[o + i] = a0[i] + x * L * e[i] + c * b[i] + h * n[i];
          v[i] = sa * w * (n[i] - slope * b[i] - dh * e[i]) + ca * t * (b[i] + slope * n[i]);
          l += v[i] * v[i];
        }
        l = Math.sqrt(l) || 1;
        for (let i = 0; i < 3; i++) A[o + 3 + i] = v[i] / l;
        for (let i = 0; i < 3; i++) A[o + 6 + i] = tendon[i];
        A[o + 9] = 0;
        A[o + 10] = c;
        A[o + 11] = t * sa;
        A[o + 12] = x * L;
        A[o + 13] = 0;
        for (let i = 0; i < 3; i++) A[o + 14 + i] = e[i];
        A[o + 17] = nx;
        o += S;
      }
    }
  }
  /* the line of a muscle from its origin to the kneecap */
  toKnee(i, B, v, pts) {
    const p = this.knee.get(i);
    if (!p) return null;
    const g = xp(B[p.body], xp(p.X, p.l)),
      w = pts || musclePath(this.M.muscles[i], B, v).pts,
      n = w.findIndex((q) => Math.abs(q[0] - g[0]) + Math.abs(q[1] - g[1]) + Math.abs(q[2] - g[2]) < 1e-9);
    return n > 0 ? smooth(w.slice(0, n + 1)) : null;
  }
  bind(k, A, gen, bodies, box, B, lines, ways, sg, side) {
    const nb = bodies.length,
      nl = lines.length,
      kind = WHO[k][1],
      map = A.b.map((b, i) => {
        const g = gen[b],
          m = box[bodies[i]],
          same = BODY[b].test(base(bodies[i])),
          lo = [g.box[0][0], g.box[0][1], sg > 0 ? g.box[0][2] : -g.box[1][2]],
          hi = [g.box[1][0], g.box[1][1], sg > 0 ? g.box[1][2] : -g.box[0][2]];
        return {
          g,
          B: B[bodies[i]],
          f: m && same ? [0, 1, 2].map((c) => (m[1][c] - m[0][c]) / (hi[c] - lo[c])) : [1, 1, 1],
          lo,
          m: m && same ? m[0] : lo,
        };
      }),
      /* a point of the atlas in the neutral pose of this model */
      stand = (X, w, i, by = nb + MORE) => {
        const v = [0, 0, 0];
        for (let b = 0; b < nb; b++) {
          const q = w[i * by + b];
          if (!q) continue;
          const { g, B: T, f, lo, m } = map[b],
            y = [0, 1, 2].map((c) => g.M[c][0] * X[3 * i] + g.M[c][1] * X[3 * i + 1] + g.M[c][2] * X[3 * i + 2] + g.t[c]);
          y[2] *= sg;
          for (let c = 0; c < 3; c++) y[c] = m[c] + (y[c] - lo[c]) * f[c];
          for (let c = 0; c < 3; c++) v[c] += q * (T.R[3 * c] * y[0] + T.R[3 * c + 1] * y[1] + T.R[3 * c + 2] * y[2] + T.p[c]);
        }
        return v;
      },
      /* the nearest place on one line: how far away, and where along it */
      close = (P, v) => {
        let d2 = Infinity,
          u = 0;
        for (let j = 0; j < N - 1; j++) {
          const a = 3 * j,
            dx = P[a + 3] - P[a],
            dy = P[a + 4] - P[a + 1],
            dz = P[a + 5] - P[a + 2],
            ll = dx * dx + dy * dy + dz * dz || 1e-12,
            t = Math.max(0, Math.min(1, ((v[0] - P[a]) * dx + (v[1] - P[a + 1]) * dy + (v[2] - P[a + 2]) * dz) / ll)),
            ex = P[a] + t * dx - v[0],
            ey = P[a + 1] + t * dy - v[1],
            ez = P[a + 2] + t * dz - v[2],
            e = ex * ex + ey * ey + ez * ez;
          if (e < d2) {
            d2 = e;
            u = j + t;
          }
        }
        return [d2, u];
      },
      mesh = part(mould(A, nb, this.fine), nb + MORE, nl, (X, w, i) => {
        const v = stand(X, w, i);
        return ways.map((q) => Math.sqrt(close(q.pt, v)[0]));
      }),
      { X, near, own } = mesh,
      n = near.length,
      col = nb + MORE,
      W = mesh.W.filter((_, i) => i % col < nb),
      extra = (i, c) => mesh.W[i * col + nb + c],
      U = new Float32Array(n * nl),
      Q = new Float32Array(n * nl),
      O = new Float32Array(n * 3),
      um = new Float32Array(n),
      /* how much a point follows the bones next to it instead of the line of the model */
      hold = STICK[k],
      V = new Float32Array(n * 3),
      h = hold ? new Float32Array(n) : null,
      c0 = new Float64Array(3);
    for (let i = 0; i < n; i++) {
      const v = stand(X, W, i, nb);
      c0.fill(0);
      let qs = 0;
      const at = [];
      for (let l = 0; l < nl; l++) {
        const [d2, u] = close(ways[l].pt, v),
          w = 1 / (d2 + 1e-5) ** 1.5;
        U[i * nl + l] = u;
        Q[i * nl + l] = w;
        qs += w;
        at.push(u);
      }
      for (let l = 0; l < nl; l++) {
        const w = (Q[i * nl + l] /= qs),
          P = ways[l].pt,
          j = Math.min(N - 2, Math.floor(at[l])),
          t = at[l] - j;
        um[i] += (w * at[l]) / (N - 1);
        for (let c = 0; c < 3; c++) c0[c] += w * (P[3 * j + c] + t * (P[3 * j + 3 + c] - P[3 * j + c]));
      }
      for (let c = 0; c < 3; c++) O[3 * i + c] = v[c] - c0[c];
      V.set(v, 3 * i);
      if (hold) h[i] = hold(um[i]);
    }
    /* Slender muscles begin and end where the model attaches them. In the atlas they reach a little farther; that part would keep the
       direction of the bone and stand out like a hook when the joint is bent. The first and last 8 cm are pushed together instead. */
    if (SNUG[k] && nl === 1) {
      const P = ways[0].pt,
        L = ways[0].L,
        Z = 0.08,
        z = 3 * (N - 1),
        dir = (a, b) => {
          const d = [0, 1, 2].map((c) => P[b + c] - P[a + c]),
            l = Math.hypot(...d) || 1;
          return d.map((x) => x / l);
        },
        t0 = dir(0, 9),
        t1 = dir(z - 9, z),
        over = (i, t) => O[3 * i] * t[0] + O[3 * i + 1] * t[1] + O[3 * i + 2] * t[2],
        s = Float64Array.from({ length: n }, (_, i) =>
          um[i] < 0.001 ? Math.min(0, over(i, t0)) : um[i] > 0.999 ? L + Math.max(0, over(i, t1)) : um[i] * L,
        ),
        lo = -s.reduce((a, b) => Math.min(a, b), 0),
        hi = s.reduce((a, b) => Math.max(a, b), 0) - L;
      for (let i = 0; i < n; i++) {
        let x = s[i];
        if (um[i] < 0.001) for (let c = 0; c < 3; c++) O[3 * i + c] -= s[i] * t0[c];
        if (um[i] > 0.999) for (let c = 0; c < 3; c++) O[3 * i + c] -= (s[i] - L) * t1[c];
        if (x < Z && lo > 0) x = Z - ((Z - x) * Z) / (Z + lo);
        if (x > L - Z && hi > 0) x = L - Z + ((x - L + Z) * Z) / (Z + hi);
        const u = Math.max(0, Math.min(1, x / L)) * (N - 1),
          j = Math.min(N - 2, Math.floor(u));
        U[i] = u;
        um[i] = u / (N - 1);
        for (let c = 0; c < 3; c++) V[3 * i + c] = P[3 * j + c] + (u - j) * (P[3 * j + 3 + c] - P[3 * j + c]) + O[3 * i + c];
      }
      /* and it leaves the bone along the line of the model: the middle of the shape swings out only over the first third */
      const J = 24,
        M = Array.from({ length: J + 1 }, () => [0, 0, 0, 1e-9]);
      for (let i = 0; i < n; i++)
        for (let j = 0; j <= J; j++) {
          const w = Math.exp(-(((um[i] * J - j) / 0.9) ** 2));
          for (let c = 0; c < 3; c++) M[j][c] += w * O[3 * i + c];
          M[j][3] += w;
        }
      for (let i = 0; i < n; i++) {
        const g = 1 - step(0, 0.33, um[i]),
          x = um[i] * J,
          j = Math.min(J - 1, Math.floor(x));
        for (let c = 0; c < 3; c++) {
          const m = g * (M[j][c] / M[j][3] + (x - j) * (M[j + 1][c] / M[j + 1][3] - M[j][c] / M[j][3]));
          O[3 * i + c] -= m;
          V[3 * i + c] -= m;
        }
      }
    }
    /* The atlas and the model do not agree on where the kneecap sits on the thigh. Over the last 12 cm the tendons of the quadriceps
       are led to the place where the model attaches them. */
    if (QUAD.test(k) && this.knee.has(lines[0])) {
      const P = ways[0].pt,
        L = ways[0].L,
        z = 3 * (N - 1),
        tg = [0, 1, 2].map((c) => P[z + c] - P[z - 6 + c]),
        tl = Math.hypot(...tg),
        /* how far along the line a point is, also beyond its end */
        along = (i) => um[i] * L + (um[i] > 0.999 ? (O[3 * i] * tg[0] + O[3 * i + 1] * tg[1] + O[3 * i + 2] * tg[2]) / tl : 0),
        s = Array.from({ length: n }, (_, i) => along(i)),
        end = s.reduce((a, b) => Math.max(a, b), 0),
        e = [0, 0, 0, 0];
      for (let i = 0; i < n; i++)
        if (s[i] > end - 0.014) {
          const x = um[i] > 0.999 ? (O[3 * i] * tg[0] + O[3 * i + 1] * tg[1] + O[3 * i + 2] * tg[2]) / tl / tl : 0;
          for (let c = 0; c < 3; c++) e[c] += O[3 * i + c] - x * tg[c];
          e[3]++;
        }
      /* sideways onto the line, and back until the shape ends 3 mm below the edge of the kneecap */
      const back = (end - L - 0.003) / tl;
      for (let i = 0; i < n; i++) {
        const x = Math.max(0, Math.min(1, 1 - (end - s[i]) / 0.12)),
          w = x * x * (3 - 2 * x);
        for (let c = 0; c < 3; c++) O[3 * i + c] -= w * (e[c] / e[3] + back * tg[c]);
      }
    }
    for (const e of [0, 1]) if (LOOSE[k] !== e) this.settle(e, lines, ways, um, O, V, B);
    /* where every point lies among the fibres: two places across them, which stay the same along a fibre (calculated once for the
       atlas), and the place along the muscle. And how much of the point is flesh; the rest is tendon. */
    const G = new Float32Array(n * 4),
      be = new Float32Array(n),
      len = ways.reduce((s, w) => s + w.L, 0) / nl;
    let r2 = 0;
    for (let i = 0; i < n; i++) r2 += (extra(i, 1) ** 2 + extra(i, 2) ** 2) / n;
    /* pennation as a turn per metre along the muscle; below zero: feathered on both sides of a middle line */
    const turn = Math.tan(Math.min(0.5, this.M.muscles[lines[0]].al || 0)) / Math.max(0.004, Math.sqrt(r2));
    for (let i = 0; i < n; i++) {
      G[4 * i] = extra(i, 1);
      G[4 * i + 1] = extra(i, 2);
      G[4 * i + 2] = um[i] * len;
      G[4 * i + 3] = kind === "one" ? turn : kind === "two" ? -turn - 1e-4 : 0;
      be[i] = kind === "tendon" ? 0 : extra(i, 0);
    }
    let F = mesh.F;
    /* flesh turns into tendon over two to three centimetres */
    if (kind !== "tendon") {
      const q = new Float32Array(n),
        m = new Float32Array(n);
      for (const v of F) m[v] += 2;
      for (let r = 0; r < 5; r++) {
        q.fill(0);
        for (let i = 0; i < F.length; i += 3)
          for (let j = 0; j < 3; j++) q[F[i + j]] += be[F[i + ((j + 1) % 3)]] + be[F[i + ((j + 2) % 3)]];
        for (let i = 0; i < n; i++) if (m[i]) be[i] = 0.4 * be[i] + (0.6 * q[i]) / m[i];
      }
    }
    if (sg < 0) {
      F = new Uint32Array(F);
      for (let i = 0; i < F.length; i += 3) {
        const t = F[i];
        F[i] = F[i + 1];
        F[i + 1] = t;
      }
    }
    /* where the shape begins and ends on each line */
    const ends = lines.map((_, l) => {
      let a = N - 1,
        b = 0;
      for (let i = 0; i < n; i++)
        if (Q[i * nl + l] > 0.34) {
          a = Math.min(a, U[i * nl + l]);
          b = Math.max(b, U[i * nl + l]);
        }
      return [a, b];
    });
    /* a muscle with several lines has one colour per line: points on a border are kept twice, so that no colour is mixed */
    const twin = [],
      line = [];
    let F2 = F;
    if (nl > 1) {
      const seen = new Map();
      F2 = new Uint32Array(F.length);
      for (let i = 0; i < F.length; i++) {
        const v = F[i],
          l = own[(i / 3) | 0];
        if (near[v] === l) F2[i] = v;
        else {
          const key = v * 8 + l;
          if (!seen.has(key)) {
            seen.set(key, n + twin.length);
            twin.push(v);
            line.push(l);
          }
          F2[i] = seen.get(key);
        }
      }
    }
    return {
      k,
      side,
      n,
      nl,
      nb,
      lines,
      bodies,
      U,
      Q,
      O,
      W,
      near,
      um,
      G,
      be,
      F,
      F2,
      twin,
      line,
      ends,
      L0: ways.map((w) => w.L),
      mid: ways[0].pt.map((_, i) => ways.reduce((q, w) => q + w.pt[i], 0) / nl),
      V,
      h,
      tendon: kind === "tendon",
    };
  }
  /* The model attaches its muscles at points that can lie some millimetres beside the drawn bone, and the atlas is a different person. An end
     that floats in the air is laid on its bone; the change fades out over the last centimetres. Where the last part of the tendon would run
     through the bone, it is lifted onto its surface. e: 0 start, 1 end */
  settle(e, lines, ways, um, O, V, B) {
    const pts = this.M.muscles[lines[0]].pts,
      body = pts[e ? pts.length - 1 : 0].body,
      X = B[body],
      n = um.length,
      L = ways.reduce((q, w) => q + w.L, 0) / ways.length,
      z = 3 * (N - 1),
      P = ways[0].pt,
      g = [0, 1, 2].map((c) => (e ? P[z + c] - P[z - 9 + c] : P[c] - P[9 + c])),
      l = Math.hypot(...g) || 1,
      /* how far a point is from the end of the shape, also where the shape is longer than the line */
      x = Float64Array.from({ length: n }, (_, i) => {
        const u = e ? 1 - um[i] : um[i];
        return u * L - (u < 0.001 && lines.length === 1 ? (O[3 * i] * g[0] + O[3 * i + 1] * g[1] + O[3 * i + 2] * g[2]) / l : 0);
      }),
      x0 = x.reduce((a, b) => Math.min(a, b), 1e9),
      Z = Math.min(0.05, 0.3 * L),
      near = [],
      tip = [];
    if (!X || !this.parts.some((p) => this.names[p.body] === body)) return;
    for (let i = 0; i < n; i++)
      if (x[i] - x0 < Z) {
        near.push(i);
        if (x[i] - x0 < 0.008) tip.push(i);
      }
    if (tip.length < 5) return;
    const at = (i) => inv(X, V.subarray(3 * i, 3 * i + 3)),
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9],
      q = tip.map(at);
    for (const p of near.map(at))
      for (let c = 0; c < 3; c++) {
        lo[c] = Math.min(lo[c], p[c] - 0.022);
        hi[c] = Math.max(hi[c], p[c] + 0.022);
      }
    const S = skin(this.parts, this.names, body, lo, hi);
    if (S.p.length < 30) return;
    const move = [0, 0, 0];
    for (let r = 0; r < 8; r++) {
      const f = q.map((p) => above(S, p)).sort((a, b) => a.h - b.h),
        half = f.slice(0, Math.ceil(f.length / 2)),
        h = half.reduce((s, a) => s + a.h, 0) / half.length;
      /* it touches already */
      if (!r && f.some((a) => a.h < 0.001 && a.d < 0.004)) return;
      if (Math.abs(h - 0.0007) < 0.0002) break;
      const m = [0, 1, 2].map((c) => half.reduce((s, a) => s + S.n[a.j + c], 0) / half.length),
        w = Math.hypot(...m) || 1;
      for (let c = 0; c < 3; c++) {
        const d = (-(h - 0.0007) * m[c]) / w;
        move[c] += d;
        for (const p of q) p[c] += d;
      }
    }
    const far = Math.hypot(...move);
    if (far > 0.018) return;
    const lab = (v) => [0, 1, 2].map((c) => X.R[3 * c] * v[0] + X.R[3 * c + 1] * v[1] + X.R[3 * c + 2] * v[2]),
      shift = (i, v) => {
        for (let c = 0; c < 3; c++) {
          O[3 * i + c] += v[c];
          V[3 * i + c] += v[c];
        }
      },
      d = lab(move);
    for (const i of near) shift(i, mulS(d, 1 - step(0, Z, x[i] - x0)));
    /* slice by slice: how far the inner side would lie under the surface of the bone */
    const J = 12,
      lift = Array.from({ length: J + 1 }, () => [0, 0, 0]);
    for (const i of near) {
      const j = Math.round(((x[i] - x0) / Z) * J),
        a = above(S, at(i));
      if (a.d > 0.008) continue;
      const need = Math.min(0.006, 0.0005 - a.h);
      if (need > Math.hypot(...lift[j])) lift[j] = [0, 1, 2].map((c) => S.n[a.j + c] * need);
    }
    for (let r = 0; r < 2; r++)
      for (let c = 0, b = 0; c < 3; c++, b = 0)
        for (let j = 0; j <= J; j++) {
          const v = lift[j][c];
          lift[j][c] = ((j ? b : v) + 2 * v + (j < J ? lift[j + 1][c] : 0)) / 4;
          b = v;
        }
    for (const i of near) {
      const y = ((x[i] - x0) / Z) * J,
        j = Math.min(J - 1, Math.floor(y));
      shift(i, lab([0, 1, 2].map((c) => lift[j][c] + (y - j) * (lift[j + 1][c] - lift[j][c]))));
    }
  }
  count(keep) {
    let v = 0,
      f = 0;
    for (const s of this.set)
      if (s.lines.some((i) => keep[i])) {
        v += s.n + s.twin.length;
        f += s.F.length;
      }
    return [v, f];
  }
  /* to which muscle of the model every point belongs, counted from 1; after the muscles come the tendons that have names */
  who(A, v0, keep) {
    let o = v0;
    for (const s of this.set) {
      if (!s.lines.some((i) => keep[i])) continue;
      for (let i = 0; i < s.n; i++) A[o++] = s.id || s.lines[s.near[i]] + 1;
      for (const l of s.line) A[o++] = s.id || s.lines[l] + 1;
    }
  }
  /* writes points, outward directions, colours and fibre places of all kept muscles into A from vertex v0 on */
  /* quick: while the film runs, the outward directions turn with the bones instead of being calculated from the triangles, and what
     never changes is not written again (still: it is in A already) */
  write(A, S, v0, B, way, col, size, keep, act, rings, quick, still) {
    let o = v0;
    const R = {},
      T = {};
    for (const n in this.B0) {
      const a = B[n].R,
        b = this.B0[n].R;
      R[n] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++)
          R[n][3 * i + j] = a[3 * i] * b[3 * j] + a[3 * i + 1] * b[3 * j + 1] + a[3 * i + 2] * b[3 * j + 2];
      const q = this.B0[n].p,
        r = R[n];
      T[n] = [0, 1, 2].map((i) => B[n].p[i] - r[3 * i] * q[0] - r[3 * i + 1] * q[1] - r[3 * i + 2] * q[2]);
    }
    for (const s of this.set) {
      if (!s.lines.some((i) => keep[i])) continue;
      const { n, nl, nb, U, Q, O, W, near, um, G, be, F } = s,
        P = s.lines.map((i) => way(i, QUAD.test(s.k))),
        rb = s.bodies.map((b) => R[b]),
        tb = s.bodies.map((b) => T[b]),
        { V, h: held } = s,
        fat = P.map((p, l) => Math.max(0.8, Math.min(1.25, Math.sqrt(s.L0[l] / p.L)))),
        sz = s.lines.map((i) => size(i)),
        cs = s.lines.map((i) => col(i)),
        ac = s.lines.map((i) => act(i)),
        z0 = o,
        mid1 = (s.bulge = s.bulge || um.map((u) => Math.sin(Math.PI * u))),
        N0 = quick ? outward(s) : null,
        ring = rings ? around(s) : null;
      s.at = z0;
      for (let i = 0; i < n; i++) {
        let x = 0,
          y = 0,
          z = 0,
          f = 0,
          g = 0,
          tx = 0,
          ty = 0,
          tz = 0;
        for (let l = 0; l < nl; l++) {
          const w = Q[i * nl + l];
          if (w < 0.0005) continue;
          const u = U[i * nl + l],
            j = u >= N - 1 ? N - 2 : u | 0,
            t = u - j,
            p = P[l].pt,
            a = 3 * j,
            dx = p[a + 3] - p[a],
            dy = p[a + 4] - p[a + 1],
            dz = p[a + 5] - p[a + 2];
          x += w * (p[a] + t * dx);
          y += w * (p[a + 1] + t * dy);
          z += w * (p[a + 2] + t * dz);
          tx += w * dx;
          ty += w * dy;
          tz += w * dz;
          f += w * fat[l];
          g += w * sz[l];
        }
        const ox = O[3 * i],
          oy = O[3 * i + 1],
          oz = O[3 * i + 2];
        let m0 = 0,
          m1 = 0,
          m2 = 0,
          m3 = 0,
          m4 = 0,
          m5 = 0,
          m6 = 0,
          m7 = 0,
          m8 = 0;
        for (let b = 0, j = i * nb; b < nb; b++, j++) {
          const w = W[j];
          if (w === 0) continue;
          const r = rb[b];
          m0 += w * r[0];
          m1 += w * r[1];
          m2 += w * r[2];
          m3 += w * r[3];
          m4 += w * r[4];
          m5 += w * r[5];
          m6 += w * r[6];
          m7 += w * r[7];
          m8 += w * r[8];
        }
        const rx = m0 * ox + m1 * oy + m2 * oz,
          ry = m3 * ox + m4 * oy + m5 * oz,
          rz = m6 * ox + m7 * oy + m8 * oz;
        const l0 = Math.sqrt(ox * ox + oy * oy + oz * oz),
          l1 = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1,
          k = (l0 / l1) * g * (1 + (f - 1) * mid1[i]),
          c = cs[near[i]],
          h = be[i],
          q = S * o;
        A[q] = x + rx * k;
        A[q + 1] = y + ry * k;
        A[q + 2] = z + rz * k;
        if (held && held[i]) {
          const a = held[i],
            vx = V[3 * i],
            vy = V[3 * i + 1],
            vz = V[3 * i + 2];
          let px = 0,
            py = 0,
            pz = 0;
          for (let b = 0; b < nb; b++) {
            const w = W[i * nb + b];
            if (!w) continue;
            const r = rb[b],
              t = tb[b];
            px += w * (r[0] * vx + r[1] * vy + r[2] * vz + t[0]);
            py += w * (r[3] * vx + r[4] * vy + r[5] * vz + t[1]);
            pz += w * (r[6] * vx + r[7] * vy + r[8] * vz + t[2]);
          }
          A[q] += a * (px - A[q]);
          A[q + 1] += a * (py - A[q + 1]);
          A[q + 2] += a * (pz - A[q + 2]);
        }
        if (N0) {
          const x = N0[3 * i],
            y = N0[3 * i + 1],
            z = N0[3 * i + 2];
          A[q + 3] = m0 * x + m1 * y + m2 * z;
          A[q + 4] = m3 * x + m4 * y + m5 * z;
          A[q + 5] = m6 * x + m7 * y + m8 * z;
        } else A[q + 3] = A[q + 4] = A[q + 5] = 0;
        A[q + 6] = c[0];
        A[q + 7] = c[1];
        A[q + 8] = c[2];
        if (!still) {
          A[q + 9] = h;
          A[q + 10] = ring ? ring[2 * i] : G[4 * i];
          A[q + 11] = ring ? ring[2 * i + 1] : G[4 * i + 1];
          A[q + 12] = G[4 * i + 2];
          A[q + 13] = G[4 * i + 3];
        }
        A[q + 14] = ring ? s.girth : tx;
        A[q + 15] = ty;
        A[q + 16] = tz;
        A[q + 17] = ac[near[i]] * h;
        o++;
      }
      /* outward directions from the triangles */
      for (let i = N0 ? F.length : 0; i < F.length; i += 3) {
        const a = S * (z0 + F[i]),
          b = S * (z0 + F[i + 1]),
          c = S * (z0 + F[i + 2]),
          ux = A[b] - A[a],
          uy = A[b + 1] - A[a + 1],
          uz = A[b + 2] - A[a + 2],
          vx = A[c] - A[a],
          vy = A[c + 1] - A[a + 1],
          vz = A[c + 2] - A[a + 2],
          nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        A[a + 3] += nx;
        A[a + 4] += ny;
        A[a + 5] += nz;
        A[b + 3] += nx;
        A[b + 4] += ny;
        A[b + 5] += nz;
        A[c + 3] += nx;
        A[c + 4] += ny;
        A[c + 5] += nz;
      }
      for (let i = N0 ? o : z0; i < o; i++) {
        const q = S * i,
          l = Math.sqrt(A[q + 3] ** 2 + A[q + 4] ** 2 + A[q + 5] ** 2) || 1;
        A[q + 3] /= l;
        A[q + 4] /= l;
        A[q + 5] /= l;
      }
      s.twin.forEach((v, i) => {
        const a = S * (z0 + v),
          q = S * o++,
          h = be[v],
          c = cs[s.line[i]];
        A.copyWithin(q, a, a + S);
        for (let j = 0; j < 3; j++) A[q + 6 + j] = c[j];
        A[q + 17] = ac[s.line[i]] * h;
      });
    }
    return o;
  }
}
/* the outward directions in the neutral pose */
function outward(s) {
  if (s.N0) return s.N0;
  const { V, F, n } = s,
    N0 = new Float32Array(3 * n);
  for (let i = 0; i < F.length; i += 3) {
    const [a, b, c] = [3 * F[i], 3 * F[i + 1], 3 * F[i + 2]],
      u = [0, 1, 2].map((k) => V[b + k] - V[a + k]),
      v = [0, 1, 2].map((k) => V[c + k] - V[a + k]),
      m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const j of [a, b, c]) for (let k = 0; k < 3; k++) N0[j + k] += m[k];
  }
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(N0[3 * i], N0[3 * i + 1], N0[3 * i + 2]) || 1;
    for (let k = 0; k < 3; k++) N0[3 * i + k] /= l;
  }
  return (s.N0 = N0);
}
/* For the engraved look: where every point lies around its muscle, as a share of the way around, written as a point on a circle.
   0 is the front of the muscle. Lines at equal shares run along the muscle and are evenly spread around it. */
function around(s) {
  if (s.ring) return s.ring;
  const { n, V, um, mid } = s,
    J = 25,
    K = 48,
    at = (u) => {
      const f = Math.max(0, Math.min(N - 1.001, u * (N - 1))),
        j = f | 0,
        t = f - j;
      return [0, 1, 2].map((c) => mid[3 * j + c] + t * (mid[3 * j + 3 + c] - mid[3 * j + c]));
    },
    lo = um.reduce((a, b) => Math.min(a, b), 1),
    hi = um.reduce((a, b) => Math.max(a, b), 0),
    lev = (u) => ((u - lo) / Math.max(1e-6, hi - lo)) * (J - 1),
    C = Array.from({ length: J }, () => [0, 0, 0, 1e-9]),
    sig = 0.8;
  /* the middle of the muscle at every level */
  for (let i = 0; i < n; i++) {
    const l = lev(um[i]);
    for (let j = Math.max(0, Math.floor(l - 2)); j <= Math.min(J - 1, Math.ceil(l + 2)); j++) {
      const w = Math.exp((-(l - j) * (l - j)) / (2 * sig * sig));
      for (let c = 0; c < 3; c++) C[j][c] += w * V[3 * i + c];
      C[j][3] += w;
    }
  }
  for (const c of C) for (let k = 0; k < 3; k++) c[k] /= c[3];
  /* two directions across, carried along the muscle without turning */
  const X = [],
    Y = [],
    un = (a) => {
      const l = Math.hypot(...a) || 1;
      return a.map((x) => x / l);
    },
    tan = (j) => {
      const a = at(lo + ((hi - lo) * Math.max(0, j - 1)) / (J - 1)),
        b = at(lo + ((hi - lo) * Math.min(J - 1, j + 1)) / (J - 1));
      return un([0, 1, 2].map((c) => b[c] - a[c]));
    },
    across = (v, t) => {
      const d = v[0] * t[0] + v[1] * t[1] + v[2] * t[2];
      return un([v[0] - d * t[0], v[1] - d * t[1], v[2] - d * t[2]]);
    },
    half = J >> 1,
    t0 = tan(half);
  X[half] = across(Math.abs(t0[0]) < 0.85 ? [1, 0, 0] : [0, 1, 0], t0);
  for (let j = half + 1; j < J; j++) X[j] = across(X[j - 1], tan(j));
  for (let j = half - 1; j >= 0; j--) X[j] = across(X[j + 1], tan(j));
  for (let j = 0; j < J; j++) {
    const t = tan(j),
      x = X[j];
    Y[j] = [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]];
  }
  const polar = (i) => {
      const l = Math.max(0, Math.min(J - 1.001, lev(um[i]))),
        j = l | 0,
        t = l - j;
      let x = 0,
        y = 0;
      for (let c = 0; c < 3; c++) {
        const d = V[3 * i + c] - (C[j][c] + t * (C[j + 1][c] - C[j][c]));
        x += d * (X[j][c] + t * (X[j + 1][c] - X[j][c]));
        y += d * (Y[j][c] + t * (Y[j + 1][c] - Y[j][c]));
      }
      return [l, Math.atan2(y, x), Math.hypot(x, y)];
    },
    P = Array.from({ length: n }, (_, i) => polar(i)),
    /* the outline at every level, and how far along it an angle lies */
    R = Array.from({ length: J }, () => new Float64Array(K)),
    Q = Array.from({ length: J }, () => new Float64Array(K).fill(1e-9)),
    turn = 2 * Math.PI;
  for (const [l, a, r] of P) {
    const k0 = Math.round((a / turn) * K);
    for (let j = Math.max(0, Math.floor(l - 2)); j <= Math.min(J - 1, Math.ceil(l + 2)); j++)
      for (let k = k0 - 4; k <= k0 + 4; k++) {
        const w = Math.exp(-((l - j) ** 2) / 1.3 - ((a / turn) * K - k) ** 2 / 3),
          q = ((k % K) + K) % K;
        R[j][q] += w * r;
        Q[j][q] += w;
      }
  }
  const all = [],
    S = R.map((r, j) => {
      for (let k = 0; k < K; k++) r[k] /= Q[j][k];
      const s = [0];
      for (let k = 0; k < K; k++) {
        const a = r[k],
          b = r[(k + 1) % K];
        s.push(s[k] + Math.sqrt(Math.max(1e-9, ((a + b) / 2) ** 2 * (turn / K) ** 2 + (b - a) ** 2)));
      }
      all.push(s[K]);
      return s.map((x) => x / s[K]);
    });
  /* the way around the thick part (m): it decides how many lines a muscle gets */
  s.girth = all.sort((a, b) => a - b)[Math.floor(0.8 * J)];
  const out = (s.ring = new Float32Array(2 * n));
  for (let i = 0; i < n; i++) {
    const [l, a] = P[i],
      j = l | 0,
      t = l - j,
      f = ((((a / turn) % 1) + 1) % 1) * K,
      k = Math.min(K - 1, f | 0),
      e = f - k,
      g = (z) => S[z][k] + e * (S[z][k + 1] - S[z][k]),
      x = (g(j) + t * (g(j + 1) - g(j))) * turn;
    out[2 * i] = Math.cos(x);
    out[2 * i + 1] = Math.sin(x);
  }
  /* calm lines: every point takes on the place of its neighbours, again and again. Even spacing stays, wriggles go. At the ends,
     where all lines meet, nothing is changed. */
  const { F } = s,
    q = new Float32Array(2 * n),
    c1 = new Float32Array(n);
  for (const i of F) c1[i] += 2;
  for (let r = 0; r < 24; r++) {
    q.fill(0);
    for (let i = 0; i < F.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const a = 2 * F[i + k],
          b = 2 * F[i + ((k + 1) % 3)],
          c = 2 * F[i + ((k + 2) % 3)];
        q[a] += out[b] + out[c];
        q[a + 1] += out[b + 1] + out[c + 1];
      }
    for (let i = 0; i < n; i++) {
      const l = Math.hypot(q[2 * i], q[2 * i + 1]);
      if (l < 0.965 * c1[i]) continue;
      const x = out[2 * i] + q[2 * i] / l,
        y = out[2 * i + 1] + q[2 * i + 1] / l,
        m = Math.hypot(x, y) || 1;
      out[2 * i] = x / m;
      out[2 * i + 1] = y / m;
    }
  }
  return out;
}
/* the atlas shape as points X, columns W (shares of the bodies, then MORE) and triangles F. fine: every triangle becomes four and the surface rounder */
function mould(A, nb, fine) {
  if (!A.raw) {
    const V = bytes(A.v, Uint16Array),
      w = bytes(A.w, Uint8Array),
      e = A.e ? bytes(A.e, Uint8Array) : null,
      n = V.length / 3,
      k = nb + MORE,
      q = bytes(A.q, Int16Array),
      X = new Float32Array(3 * n),
      W = new Float32Array(k * n);
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) X[3 * i + c] = A.lo[c] + (V[3 * i + c] / 65535) * (A.hi[c] - A.lo[c]);
      let s = 0;
      for (let b = 0; b < nb; b++) s += w[i * nb + b];
      for (let b = 0; b < nb; b++) W[i * k + b] = w[i * nb + b] / s;
      W[i * k + nb] = e ? e[i] / 255 : 1;
      W[i * k + nb + 1] = (q[2 * i] / 32767) * A.qs;
      W[i * k + nb + 2] = (q[2 * i + 1] / 32767) * A.qs;
    }
    A.raw = { X, W, F: Uint32Array.from(bytes(A.f, Uint16Array)) };
  }
  if (!fine) return A.raw;
  return (A.round = A.round || loop(A.raw, nb + MORE));
}
/* one step of Loop subdivision */
function loop({ X, W, F }, nb) {
  const n = X.length / 3,
    E = new Map(),
    key = (a, b) => (a < b ? a * n + b : b * n + a);
  for (let i = 0; i < F.length; i += 3)
    for (let j = 0; j < 3; j++) {
      const a = F[i + j],
        b = F[i + ((j + 1) % 3)],
        c = F[i + ((j + 2) % 3)],
        k = key(a, b),
        e = E.get(k);
      e ? e.c.push(c) : E.set(k, { a: Math.min(a, b), b: Math.max(a, b), c: [c], i: 0 });
    }
  const m = n + E.size,
    X2 = new Float32Array(3 * m),
    W2 = new Float32Array(nb * m),
    near = Array.from({ length: n }, () => []),
    rim = Array.from({ length: n }, () => []);
  let q = n;
  for (const e of E.values()) {
    e.i = q++;
    near[e.a].push(e.b);
    near[e.b].push(e.a);
    if (e.c.length !== 2) {
      rim[e.a].push(e.b);
      rim[e.b].push(e.a);
    }
    const inner = e.c.length === 2;
    for (let c = 0; c < 3; c++)
      X2[3 * e.i + c] = inner
        ? 0.375 * (X[3 * e.a + c] + X[3 * e.b + c]) + 0.125 * (X[3 * e.c[0] + c] + X[3 * e.c[1] + c])
        : 0.5 * (X[3 * e.a + c] + X[3 * e.b + c]);
    for (let b = 0; b < nb; b++) W2[nb * e.i + b] = 0.5 * (W[nb * e.a + b] + W[nb * e.b + b]);
  }
  for (let i = 0; i < n; i++) {
    const r = rim[i],
      l = r.length ? r : near[i],
      k = l.length,
      beta = r.length ? (k === 2 ? 0.125 : 0) : k > 3 ? 3 / (8 * k) : k === 3 ? 3 / 16 : 0;
    for (let c = 0; c < 3; c++) {
      let s = 0;
      for (const j of l) s += X[3 * j + c];
      X2[3 * i + c] = (1 - k * beta) * X[3 * i + c] + beta * s;
    }
    for (let b = 0; b < nb; b++) W2[nb * i + b] = W[nb * i + b];
  }
  const F2 = new Uint32Array(4 * F.length);
  let o = 0;
  for (let i = 0; i < F.length; i += 3) {
    const [a, b, c] = [F[i], F[i + 1], F[i + 2]],
      x = E.get(key(a, b)).i,
      y = E.get(key(b, c)).i,
      z = E.get(key(c, a)).i;
    F2.set([a, x, z, x, b, y, z, y, c, x, y, z], o);
    o += 12;
  }
  return { X: X2, W: W2, F: F2 };
}
/* a broad muscle has several lines in the model. Every triangle belongs to the nearest one; triangles on a border are cut
   exactly where two lines are equally far away. */
function part({ X, W, F }, nb, nl, far) {
  const n = X.length / 3;
  if (nl < 2) return { X, W, F, near: new Uint8Array(n), own: null };
  const D = [],
    near = [],
    xs = Array.from(X),
    ws = Array.from(W),
    f = [],
    own = [],
    cut = new Map();
  for (let i = 0; i < n; i++) {
    const d = far(X, W, i);
    D.push(d);
    near.push(d.indexOf(Math.min(...d)));
  }
  const mix = (l, s) => {
      const i = near.length;
      for (let c = 0; c < 3; c++) xs.push(l.reduce((q, a, j) => q + s[j] * xs[3 * a + c], 0));
      for (let b = 0; b < nb; b++) ws.push(l.reduce((q, a, j) => q + s[j] * ws[nb * a + b], 0));
      near.push(near[l[0]]);
      return i;
    },
    on = (a, b) => {
      const k = a < b ? a * n + b : b * n + a;
      if (!cut.has(k)) {
        const [p, q] = a < b ? [a, b] : [b, a],
          g = D[p][near[p]] - D[p][near[q]],
          h = D[q][near[p]] - D[q][near[q]],
          t = Math.max(0.02, Math.min(0.98, g / (g - h || -1e-9)));
        cut.set(k, mix([p, q], [1 - t, t]));
      }
      return cut.get(k);
    },
    put = (l, ...v) => {
      f.push(...v);
      own.push(l);
    };
  for (let i = 0; i < F.length; i += 3) {
    let [a, b, c] = [F[i], F[i + 1], F[i + 2]];
    const [x, y, z] = [near[a], near[b], near[c]];
    if (x === y && y === z) put(x, a, b, c);
    else if (x !== y && y !== z && z !== x) {
      const m = mix([a, b, c], [1 / 3, 1 / 3, 1 / 3]),
        p = on(a, b),
        q = on(b, c),
        r = on(c, a);
      put(x, a, p, m);
      put(x, a, m, r);
      put(y, b, q, m);
      put(y, b, m, p);
      put(z, c, r, m);
      put(z, c, m, q);
    } else {
      while (near[b] !== near[c]) [a, b, c] = [b, c, a];
      const p = on(a, b),
        r = on(c, a);
      put(near[a], a, p, r);
      put(near[b], p, b, c);
      put(near[b], p, c, r);
    }
  }
  return { X: Float32Array.from(xs), W: Float32Array.from(ws), F: Uint32Array.from(f), near: Uint8Array.from(near), own };
}

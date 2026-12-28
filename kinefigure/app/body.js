/* A model as something to draw: which bone shape sits on which body, and muscles as solid shapes. */
import { place, values, musclePath, xp, mv, XX, add, sub, mulS, unit, cross, dot, len, dist } from "./osim.js";
import { unpack, sphere, cylinder, brick, finish } from "./mesh.js";
import { Bones } from "./bones.js";
import { Flesh, smooth, N, SOFT } from "./flesh.js";
/* numbers per point: place 3, outward 3, colour 3 + share of muscle, place across and along the fibres 4, fibre direction 3, activity */
export const STRIDE = 18;
/* the outermost points of a shape in 26 directions: enough to know how much room it takes in any view */
const DIR = [];
for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) DIR.push([x, y, z]);
function edge(v) {
  const k = new Set();
  for (const [x, y, z] of DIR) {
    let b = 0,
      m = -1e9;
    for (let i = 0; i < v.length; i += 3) {
      const d = v[i] * x + v[i + 1] * y + v[i + 2] * z;
      if (d > m) {
        m = d;
        b = i;
      }
    }
    k.add(b);
  }
  return [...k].map((i) => [v[i], v[i + 1], v[i + 2]]);
}
/* how bright a bone is drawn: the light falls on the legs, the trunk, arms and skull stay quieter */
const toneOf = (b, n) =>
  /skull|jaw|head/i.test(b + " " + n)
    ? 0.42
    : /humer|ulna|radius|hand|wrist|finger|thumb|carp|phalanx|scapula|clavic|shoulder|\b\d(mc|proximal|mid|distal)/i.test(
          b + " " + n,
        )
      ? 0.55
      : /torso|thorax|rib|sternum|cerv|spine|lumbar|abdomen|trunk|head/i.test(b + " " + n)
        ? 0.6
        : 1;
const prim = {};
const solid = (t) => (prim[t] = prim[t] || (t === "sphere" ? sphere() : t === "brick" ? brick() : cylinder()));
export class Body {
  constructor(M, lib, own) {
    this.M = M;
    this.names = Object.keys(M.bodies);
    this.idx = Object.fromEntries(this.names.map((n, i) => [n, i]));
    this.parts = [];
    this.missing = [];
    this.used = [];
    this.off = new Set();
    const cache = (this.cache = {});
    const find = (f) => {
        const k = f.toLowerCase().replace(/^.*[\/\\]/, ""),
          b = k.replace(/\.(vtp|stl|obj|ply)$/, "");
        if (cache[b] !== undefined) return cache[b];
        if (own)
          for (const e of [".vtp", ".stl", ".obj"])
            if (own.has(b + e)) {
              this.used.push({ name: b + ".vtp", mesh: own.get(b + e) });
              return (cache[b] = own.get(b + e));
            }
        const p = lib && lib.find(b, older);
        if (p) this.used.push({ name: b + ".vtp", packed: p });
        return (cache[b] = p ? unpack(p) : null);
      },
      older = Bones.older(
        M.meshes.map((m) =>
          (m.file || "")
            .toLowerCase()
            .replace(/^.*[\/\\]/, "")
            .replace(/\.\w+$/, ""),
        ),
      );
    const has = new Set();
    for (const m of M.meshes) {
      if (!m.vis) continue;
      const g = m.prim ? solid(m.prim) : find(m.file);
      if (!g) {
        this.missing.push(m.file);
        continue;
      }
      has.add(m.body);
      this.parts.push(this.bake(g, m.X, m.s, this.idx[m.body], m.file || m.prim));
    }
    /* no shape for a body: a plain rod from its joint to the next ones, so that nothing is lost without a word */
    this.plain = [];
    for (const J of M.joints) {
      const b = J.b.body;
      if (has.has(b)) continue;
      const next = M.joints.filter((K) => K.a.body === b).map((K) => K.a.X.p),
        ends = next.length ? next : len(M.bodies[b].com) > 0.02 ? [mulS(M.bodies[b].com, 1.8)] : [];
      let any = false;
      for (const e of ends) {
        const L = dist(e, J.b.X.p);
        if (L < 0.015) continue;
        any = true;
        this.parts.push(this.rod(J.b.X.p, e, Math.min(0.022, L * 0.12), this.idx[b]));
      }
      if (any) this.plain.push(b);
    }
    let lo = [1e9, 1e9, 1e9],
      hi = lo.map((v) => -v);
    this.box = this.parts.map((p) => ({ body: p.body, c: edge(p.v) }));
    this.fat = Math.max(
      0,
      ...M.muscles.map((m) => {
        const L = (m.lt || 0) + m.lo,
          S = this.shape(m, L);
        return Math.sqrt(S.Ab / Math.PI);
      }),
    );
  }
  bake(g, X, s, body, name) {
    const n = g.v.length,
      v = new Float32Array(n),
      m = new Float32Array(n),
      R = X.R,
      flip = s[0] * s[1] * s[2] < 0;
    for (let i = 0; i < n; i += 3) {
      const p = mv(R, [g.v[i] * s[0], g.v[i + 1] * s[1], g.v[i + 2] * s[2]]),
        q = unit(mv(R, [g.n[i] / s[0], g.n[i + 1] / s[1], g.n[i + 2] / s[2]]));
      v.set([p[0] + X.p[0], p[1] + X.p[1], p[2] + X.p[2]], i);
      m.set(q, i);
    }
    let f = g.f;
    if (flip) {
      f = new Uint32Array(f);
      for (let i = 0; i < f.length; i += 3) {
        const t = f[i];
        f[i] = f[i + 1];
        f[i + 1] = t;
      }
    }
    return { v, n: m, f, body, name, tone: toneOf(this.names[body], name) };
  }
  rod(a, b, r, body) {
    const y = unit(sub(b, a)),
      x = unit(cross(Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], y)),
      z = cross(x, y),
      g = solid("cylinder"),
      L = dist(a, b) / 2,
      X = { R: [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], p: mulS(add(a, b), 0.5) };
    return this.bake(g, X, [r, L, r], body, "rod");
  }
  visible() {
    return this.parts.filter((p) => !this.off.has(this.names[p.body]));
  }
  /* where everything is for one set of coordinate values */
  pose(q) {
    const M = this.M,
      v = values(M, q),
      B = place(M, v),
      mats = new Float32Array(this.names.length * 12);
    this.names.forEach((n, i) => {
      const T = B[n] || B.ground,
        R = T.R,
        p = T.p;
      mats.set([R[0], R[1], R[2], p[0], R[3], R[4], R[5], p[1], R[6], R[7], R[8], p[2]], 12 * i);
    });
    const a = [1e9, 1e9, 1e9],
      b = [-1e9, -1e9, -1e9];
    this.box.forEach((x, i) => {
      const n = this.names[x.body];
      if (this.off.has(n) || n === "ground") return;
      const T = B[n];
      if (T)
        for (const c of x.c) {
          const p = xp(T, c);
          for (let k = 0; k < 3; k++) {
            a[k] = Math.min(a[k], p[k]);
            b[k] = Math.max(b[k], p[k]);
          }
        }
    });
    if (a[0] > 1e8) {
      a.fill(-0.5);
      b.fill(0.5);
    }
    const centre = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      radius = Math.max(0.05, (dist(a, b) / 2) * 1.02);
    return { v, B, mats, centre, radius, lo: a, hi: b, floor: 0 };
  }
  paths(P) {
    return (P.ways = P.ways || this.M.muscles.map((m) => musclePath(m, P.B, P.v)));
  }
  /* every path at even steps with rounded corners */
  courses(P) {
    return (P.course = P.course || this.paths(P).map((w, i) => smooth(w.pts, SOFT(this.M.muscles[i]))));
  }
  /* the lines of the quadriceps from the origin to the kneecap */
  knees(P) {
    if (!P.knee) {
      const w = this.paths(P);
      P.knee = new Map();
      for (const i of this.flesh.knee.keys()) P.knee.set(i, this.flesh.toKnee(i, P.B, P.v, w[i].pts));
    }
    return P.knee;
  }
  /* anatomical shapes for this model; there may be none */
  dressUp(atlas, fine) {
    try {
      this.flesh = atlas ? new Flesh(this.M, this.names, this.parts, atlas, fine) : null;
      if (this.flesh && !this.flesh.set.length) this.flesh = null;
    } catch (e) {
      console.error(e);
      this.flesh = null;
    }
    this.buf = null;
  }
  /* muscles as solids. size 0: thin lines; 1: full size.
     Anatomical shapes where the atlas has them. Otherwise, or on request, a spindle with the volume that the model gives:
     strength / 60 N per cm2 x fibre length. Every belly gets shorter and thicker when the muscle shortens. */
  solids(
    P,
    {
      size: thick = 1,
      colour,
      act = () => 0,
      tendon = [0.8, 0.76, 0.69],
      show,
      line = 0.0022,
      plain = false,
      fine = 1,
      rings,
      quick,
    },
  ) {
    const W = this.courses(P),
      Ms = this.M.muscles,
      S = STRIDE,
      sizeOf = (m) => (typeof thick === "function" ? thick(m) : thick),
      keep = Ms.map((m, i) => !show || show(m, i)),
      fl = plain ? null : this.flesh,
      inside = (i) => fl && fl.has.has(i) && sizeOf(Ms[i]) > 0.05,
      RN = Math.round(34 * fine),
      SN = Math.round(16 * fine),
      id = keep.map((k, i) => (!k ? "-" : inside(i) ? "a" : "s")).join("") + RN;
    if (!this.buf || this.buf.id !== id) {
      const sp = [],
        full = Ms.map((_, i) => keep[i] && inside(i)),
        [fv, ff] = fl ? fl.count(full) : [0, 0];
      let nv = 0,
        nf = 0;
      Ms.forEach((_, i) => {
        if (!keep[i] || (full[i] && !fl.strap.has(i))) return;
        const sn = full[i] ? 16 : SN,
          rn = full[i] ? (fl.strap.get(i).band ? 44 : 16) : RN;
        sp.push({ i, sn, rn, v: nv, strap: full[i] ? fl.strap.get(i) : null });
        nv += rn * (sn + 1);
        nf += (rn - 1) * sn * 6;
      });
      const I = new Uint32Array(nf + ff),
        /* where the triangles of a muscle are, for its outline */
        range = new Map();
      let q = 0;
      for (const { i, sn, rn, v, strap } of sp) {
        if (!strap) range.set(i, [q, (rn - 1) * sn * 6]);
        for (let r = 0; r < rn - 1; r++)
          for (let k = 0; k < sn; k++) {
            const a = v + r * (sn + 1) + k,
              b = a + sn + 1;
            I.set([a, a + 1, b, a + 1, b + 1, b], q);
            q += 6;
          }
      }
      let o = nv;
      if (fl)
        for (const x of fl.set) {
          if (!x.lines.some((i) => full[i])) continue;
          if (!x.tendon) for (const i of x.lines) range.set(i, [q, x.F2.length]);
          for (let i = 0; i < x.F2.length; i++) I[q++] = o + x.F2[i];
          o += x.n + x.twin.length;
        }
      const who = new Float32Array(nv + fv);
      for (const { i, sn, rn, v, strap } of sp) who.fill(strap ? strap.id : i + 1, v, v + rn * (sn + 1));
      if (fl) fl.who(who, nv, full);
      this.buf = { id, sp, full, nv, a: new Float32Array((nv + fv) * S), i: I, n: I.length, who, range };
    }
    const { sp, full, nv, a: A } = this.buf,
      cols = Ms.map((m, i) => (keep[i] ? colour(m, i) : null)),
      acts = Ms.map((m, i) => (keep[i] ? act(m, i) : 0));
    let o = 0;
    const bands = [];
    for (const { i: mi, sn, rn, strap } of sp) {
      const m = Ms[mi],
        { pt, L } = W[mi];
      if (strap && strap.band) {
        /* it lies on the thigh, so the muscles come first */
        bands.push([o, strap, rn, sn]);
        o += rn * (sn + 1) * S;
        continue;
      }
      if (strap) {
        o = this.flat(A, o, P, strap, pt, rn, sn, tendon);
        continue;
      }
      const sh = this.shape(m, L),
        col = cols[mi],
        size = sizeOf(m),
        big = Math.sqrt(sh.Ab / Math.PI);
      let nx = null;
      for (let r = 0; r < rn; r++) {
        const u = r / (rn - 1),
          fi = u * (N - 1),
          i0 = Math.min(N - 2, Math.floor(fi)),
          t = fi - i0,
          c = [0, 1, 2].map((k) => pt[3 * i0 + k] + t * (pt[3 * i0 + 3 + k] - pt[3 * i0 + k])),
          i1 = Math.max(0, i0 - 1),
          i2 = Math.min(N - 1, i0 + 2),
          tg = unit([pt[3 * i2] - pt[3 * i1], pt[3 * i2 + 1] - pt[3 * i1 + 1], pt[3 * i2 + 2] - pt[3 * i1 + 2]]);
        if (!nx) nx = unit(cross(Math.abs(tg[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], tg));
        else {
          const d = dot(nx, tg);
          nx = unit([nx[0] - d * tg[0], nx[1] - d * tg[1], nx[2] - d * tg[2]]);
        }
        const bi = cross(tg, nx);
        const x = (u - sh.a) / (sh.b - sh.a),
          bell = (x) => (x > 0 && x < 1 ? Math.pow(Math.sin(Math.PI * x), 1.15) : 0),
          wide = (h) => Math.sqrt((sh.At + (sh.Ab - sh.At) * h) / Math.PI),
          h = bell(x),
          dx = 1e-3,
          rad = line + (wide(h) - line) * Math.min(1, size),
          slope = (size * (wide(bell(x + dx)) - wide(h))) / (dx * (sh.b - sh.a) * L),
          be = size < 0.05 ? 1 : Math.min(1, h * 3.2),
          tip = r === 0 || r === rn - 1 ? rad * 0.12 : rad;
        for (let k = 0; k <= sn; k++) {
          const a = (2 * Math.PI * k) / sn,
            ca = Math.cos(a),
            sa = Math.sin(a),
            ex = nx[0] * ca + bi[0] * sa,
            ey = nx[1] * ca + bi[1] * sa,
            ez = nx[2] * ca + bi[2] * sa;
          A[o++] = c[0] + ex * tip;
          A[o++] = c[1] + ey * tip;
          A[o++] = c[2] + ez * tip;
          A[o++] = ex - tg[0] * slope;
          A[o++] = ey - tg[1] * slope;
          A[o++] = ez - tg[2] * slope;
          A[o++] = col[0];
          A[o++] = col[1];
          A[o++] = col[2];
          A[o++] = be;
          A[o++] = ca * big;
          A[o++] = sa * big;
          A[o++] = u * L;
          A[o++] = Math.tan(Math.min(0.5, sh.al)) / Math.max(0.004, big);
          A[o++] = tg[0];
          A[o++] = tg[1];
          A[o++] = tg[2];
          A[o++] = acts[mi] * be;
        }
      }
    }
    if (fl && full.some(Boolean))
      fl.write(
        A,
        S,
        nv,
        P.B,
        (i, quad) => (quad && this.knees(P).get(i)) || W[i],
        (i) => cols[i] || tendon,
        (i) => sizeOf(Ms[i]),
        full,
        (i) => acts[i],
        rings,
        quick,
        quick && this.buf.still === "" + !!rings,
      );
    for (const [at, s, rn, sn] of bands) fl.band(A, S, at, P.B, s, rn, sn, tendon, full);
    this.buf.still = "" + !!rings;
    return this.buf;
  }
  /* the tendon below the kneecap: one flat band for the whole quadriceps, about 24 mm wide and 5 mm thick */
  flat(A, o, P, strap, pt, rn, sn, tendon) {
    /* it begins where the muscle line leaves the kneecap */
    const g = xp(P.B[strap.p.body], xp(strap.p.X, strap.p.l));
    let from = 0,
      best = Infinity;
    for (let j = 0; j < N; j++) {
      const d = (pt[3 * j] - g[0]) ** 2 + (pt[3 * j + 1] - g[1]) ** 2 + (pt[3 * j + 2] - g[2]) ** 2;
      if (d < best) {
        best = d;
        from = j;
      }
    }
    from = Math.max(0, from - 1.5);
    const R = P.B[strap.shin].R,
      side = [R[2], R[5], R[8]],
      /* its lower end is laid onto the bone */
      lay = [0, 1, 2].map((k) => R[3 * k] * strap.lay[0] + R[3 * k + 1] * strap.lay[1] + R[3 * k + 2] * strap.lay[2]),
      at = (f) => {
        const j = Math.min(N - 2, Math.floor(f)),
          t = f - j,
          x = Math.max(0, Math.min(1, (f - from) / (N - 1 - from))),
          w = x * x * (3 - 2 * x);
        return [0, 1, 2].map((k) => pt[3 * j + k] + t * (pt[3 * j + 3 + k] - pt[3 * j + k]) + w * lay[k]);
      };
    for (let r = 0; r < rn; r++) {
      const x = r / (rn - 1),
        f = from + (N - 1 - from) * x,
        c = at(f),
        tg = unit(sub(at(Math.min(N - 1, f + 1)), at(Math.max(0, f - 1)))),
        d = dot(side, tg),
        nx = unit([side[0] - d * tg[0], side[1] - d * tg[1], side[2] - d * tg[2]]),
        bi = cross(tg, nx),
        end = r === 0 || r === rn - 1 ? 0.55 : 1,
        hw = (0.0092 + 0.0032 * Math.sin(Math.PI * Math.min(1, 0.2 + x))) * end,
        ht = 0.0026 * end;
      for (let k = 0; k <= sn; k++) {
        const a = (2 * Math.PI * k) / sn,
          ca = Math.cos(a),
          sa = Math.sin(a),
          n = unit([0, 1, 2].map((i) => nx[i] * ca * ht + bi[i] * sa * hw));
        for (let i = 0; i < 3; i++) A[o++] = c[i] + nx[i] * ca * hw + bi[i] * sa * ht;
        for (let i = 0; i < 3; i++) A[o++] = n[i];
        for (let i = 0; i < 3; i++) A[o++] = tendon[i];
        A[o++] = 0;
        A[o++] = ca * hw;
        A[o++] = sa * ht;
        A[o++] = x * 0.05;
        A[o++] = 0;
        for (let i = 0; i < 3; i++) A[o++] = tg[i];
        A[o++] = 0;
      }
    }
    return o;
  }
  shape(m, L) {
    const SIG = 60e4,
      V = Math.max(1e-7, (m.F / SIG) * m.lo),
      K = 6,
      lf = m.lo * Math.cos(m.al || 0),
      ref = Math.max(lf, Math.cbrt((4 * K * K * V) / Math.PI)),
      L0 = (m.lt || 0) + lf,
      Lr = L0 > 0 ? Math.min(ref, 0.92 * L0) : ref;
    let Lb = Math.min(0.94 * L, Math.max(0.4 * Lr, Lr + (L - L0)));
    if (!(L0 > 0)) Lb = Math.min(0.8 * L, ref);
    const At = Math.max(5e-6, m.F / 60e6),
      c = 0.6215,
      /* never much thicker than a third of its length: some lines in the trunk are short and strong */
      Ab = Math.max(At * 1.1, Math.min(V / (Lb * c), Math.PI * (0.18 * Lb) ** 2)),
      free = L - Lb,
      a = (free * 0.24) / L,
      b = a + Lb / L,
      w = Lb > 0 ? Math.max(0.05, Math.min(1.2, m.al || 0)) : 0;
    return { a, b, At, Ab, al: m.al || 0, V };
  }
}

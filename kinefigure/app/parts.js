/* What to cut out of a recording. Walking and running have gait cycles, a set of squats has repetitions, and a kick has a
   start and an end. This file looks for them; the start and end can always be set by hand.
   The numbers here are choices of this page. They are not rules from a paper. */
import { at } from "./files.js";
import { sideOf } from "./names.js";
export const CHOICE = {
  force: 20 /* N: a foot is on the ground */,
  contact: 0.08 /* s: shortest contact that counts */,
  ahead: 0.02 /* m: a foot that lands is at least this far ahead of the pelvis; on stairs it is not much more */,
  reach: 0.6 /* and at least this share of the leg below the pelvis, on stairs too */,
  cycle: [0.4, 2.5] /* s: shortest and longest gait cycle */,
  run: 1.2 /* s: longest gait cycle with a flight phase */,
  other: [0.3, 0.7] /* share of the cycle in which the other foot has to land */,
  alike: 0.35 /* a cycle ends in the posture in which it began: difference as a share of the largest one in between */,
  sweep: 0.2 /* m: both feet move at least this far forward and back under the pelvis */,
  kick: 0.35 /* in gait no foot that is ahead of the body comes closer to the level of the pelvis than this share of the leg */,
  least: 20 /* degrees, all joints together: less than this is standing still */,
  up: 0.55 /* share of the whole range of movement: beyond this the body is away from its resting posture */,
  down: 0.35 /* and below this it has come back */,
  edge: 0.05 /* a repetition starts and ends where 5 % of its own range is passed */,
  same: 0.6 /* two repetitions reach postures that differ by less than this share of the way from rest */,
  brief: 0.4 /* s: shortest repetition */,
  tempo: 2.5 /* and none is this many times longer or shorter than the middle one */,
  most: 0.6 /* share of all the times the body left its resting posture */,
  flight: [0.04, 0.06] /* m and s: the whole body is off the ground */,
  near: 0.5 /* s: longest time between a flight and the bend of the legs before it or after it */,
  fall: 0.4 /* and the pelvis follows at least this share of a free fall */,
  still: 0.06 /* share of the highest speed: below this nothing moves */,
  busy: 0.25 /* share of the highest speed of all joints together: above this the body is under way, whatever its main movement does */,
};
const between = (v, a, b) => Math.max(a, Math.min(b, v));
/* the recording at even steps: joint angles in degrees, places of the feet, lowest point of the body */
function track(D) {
  const M = D.model,
    m = D.motion,
    T = D.t1 - D.t0;
  if (!m || T < 0.05) return null;
  const n = between(Math.round(T / 0.01) + 1, 60, 4000),
    dt = T / (n - 1),
    t = Float64Array.from({ length: n }, (_, i) => D.t0 + i * dt),
    dep = new Set(M.couplers.map((c) => c.d)),
    Q = [];
  for (const k in m.map) {
    const c = M.coords[k];
    if (!c.turns || dep.has(k)) continue;
    /* a coupled coordinate is never written in degrees */
    const f = m.T.deg && c.rot ? 1 : 180 / Math.PI,
      y = new Float64Array(n);
    let turn = 0,
      lo = 1e9,
      hi = -1e9;
    for (let i = 0; i < n; i++) {
      let v = at(m.T, m.map[k], t[i]) * f + turn;
      if (i) while (v - y[i - 1] > 180) ((v -= 360), (turn -= 360));
      if (i) while (v - y[i - 1] < -180) ((v += 360), (turn += 360));
      y[i] = v;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    /* one joint alone cannot decide: a range above 60 degrees counts as 60 */
    if (hi - lo > 1) Q.push({ k, y, w: Math.min(1, 60 / (hi - lo)) });
  }
  const feet = Object.keys(M.bodies)
      .filter((b) => /calcn|foot|heel|(^|_)(pes|hoof|paw)(_|$)/i.test(b))
      .map((b) => ({ b, s: sideOf("_" + b) || sideOf(b), x: new Float64Array(n), y: new Float64Array(n) })),
    up = (b) => {
      const J = M.joints.find((j) => j.b.body === b);
      return J && b !== D.root ? [...J.q, ...up(J.a.body)] : [];
    },
    leg = new Set(feet.flatMap((f) => up(f.b))),
    low = new Float64Array(n),
    top = new Float64Array(n),
    rx = new Float64Array(n),
    rz = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const P = D.pose(t[i], true),
      { p: r, R } = P.B[D.root],
      h = Math.hypot(R[0], R[6]),
      /* ahead is where the pelvis points, so that a walk around a corner works too */
      a = h > 0.5 ? [R[0] / h, R[6] / h] : [D.fwd[0], D.fwd[2]];
    for (const f of feet) {
      const p = P.B[f.b].p;
      f.x[i] = (p[0] - r[0]) * a[0] + (p[2] - r[2]) * a[1];
      f.y[i] = p[1];
    }
    low[i] = P.lo[1];
    top[i] = r[1];
    rx[i] = r[0];
    rz[i] = r[2];
  }
  const reach = Math.max(0, ...feet.map((f) => f.y.reduce((m, y, i) => Math.max(m, top[i] - y), 0)));
  return {
    n,
    dt,
    t,
    Q,
    legs: Q.filter((q) => leg.has(q.k)),
    feet,
    low,
    top,
    rx,
    rz,
    reach,
    idx: (u) => between(Math.round((u - D.t0) / dt), 0, n - 1),
  };
}
const apart = (Q, i, j) => {
  let s = 0;
  for (const q of Q) s += ((q.y[i] - q.y[j]) * q.w) ** 2;
  return Math.sqrt(s);
};
/* foot on the ground, from the forces that act on the feet */
export function contacts(D) {
  const on = [];
  if (!D.force) return on;
  const T = D.force.T;
  for (const f of D.force.list) {
    if (!f.foot) continue;
    /* mostly the y column; not where the lab has another vertical, or the force is written in the axes of a body */
    const y = f.inV || D.model.turn ? T.t.map((_, i) => D.lift(f, i)) : T.c[f.v[1]];
    let a = null;
    for (let i = 0; i < T.n; i++) {
      const k = y[i] > CHOICE.force;
      if (k && a === null) a = i;
      if ((!k || i === T.n - 1) && a !== null) {
        /* a contact that is cut off by the start or the end of the file may be short */
        const from = T.t[a] - T.t[0] < 0.03,
          to = i === T.n - 1 && k;
        if (from || to || T.t[i] - T.t[a] > CHOICE.contact)
          on.push({ s: f.side, f, a: from ? -Infinity : T.t[a], b: to ? Infinity : T.t[i] });
        a = null;
      }
    }
  }
  return on;
}
/* moments at which a foot lands: from the force, and where a step missed the plate from the foot that is farthest ahead */
function strikes(D, K, on) {
  const w = [];
  for (const f of K.feet) {
    const g = Math.max(2, Math.round(0.35 / K.dt));
    for (let i = 2; i < K.n - 2; i++) {
      let peak = true;
      for (let j = Math.max(0, i - g); j <= Math.min(K.n - 1, i + g) && peak; j++) if (f.x[j] > f.x[i] + 1e-9) peak = false;
      if (
        peak &&
        f.x[i] > CHOICE.ahead &&
        K.top[i] - f.y[i] > CHOICE.reach * K.reach &&
        !(w.length && w[w.length - 1].s === f.s && K.t[i] - w[w.length - 1].t < 0.3)
      )
        w.push({ s: f.s, t: K.t[i] });
    }
  }
  const hits = [];
  /* a recording is often cut at a landing: a foot that is on the ground and ahead at the very start may just have landed */
  for (const f of K.feet)
    if (
      f.x[0] > CHOICE.ahead &&
      on.some((o) => o.s === f.s && o.a === -Infinity && o.b - K.t[0] > CHOICE.contact) &&
      !hits.some((h) => h.s === f.s)
    )
      hits.push({ s: f.s, t: K.t[0], first: true });
  /* plates that do not say which foot they belong to: their force still tells when a foot landed */
  const loose = on.filter((o) => !o.s && isFinite(o.a)).map((o) => o.a);
  for (const s of ["r", "l", ""]) {
    const F = on.filter((o) => o.s === s && isFinite(o.a)).map((o) => o.a),
      A = w.filter((o) => o.s === s).map((o) => o.t),
      lag = F.map((a) => A.map((k) => a - k).filter((d) => Math.abs(d) < 0.12)[0]).filter((d) => d !== undefined),
      L = lag.length ? lag.reduce((a, b) => a + b, 0) / lag.length : 0,
      /* est: no force was measured for this landing; its moment is estimated from the place of the foot */
      all = F.map((t) => ({ t }));
    for (const k of A) {
      if (F.some((a) => Math.abs(a - k) < 0.15)) continue;
      /* the start of a force on a plate without a side, close to the moment at which this foot is farthest ahead */
      const near = s
        ? loose.filter((a) => Math.abs(a - k) < 0.12).sort((p, q) => Math.abs(p - k) - Math.abs(q - k))[0]
        : undefined;
      all.push(near !== undefined ? { t: near } : { t: k + L, est: true });
    }
    all.sort((a, b) => a.t - b.t);
    hits.push(
      ...all.filter((x) => !hits.some((h) => h.s === s && Math.abs(h.t - x.t) < 0.15)).map((x) => ({ s, t: x.t, est: !!x.est })),
    );
  }
  return hits.sort((a, b) => a.t - b.t);
}
/* is everything measured from a to b: activation, and a force under the body all the time */
function covered(D, a, b, always) {
  /* the table that colours the muscles */
  const T = (D.act || D.mforce || {}).T,
    act = !T || (a >= T.t[0] - 1e-6 && b <= T.t[T.n - 1] + 0.02),
    /* of parts that it does not cover whole, the one of which it covers most comes first */
    share = act || !T ? 0 : Math.max(0, Math.min(b, T.t[T.n - 1]) - Math.max(a, T.t[0])) / Math.max(1e-9, b - a);
  let force = true;
  if (D.force) {
    const F = D.force.T;
    for (let k = 1; k < 20 && force; k++) {
      const u = a + ((b - a) * k) / 20;
      let s = 0;
      if (D.model.turn || D.force.list.some((f) => f.inV)) {
        for (const f of D.forcesAt(u)) if (f.foot) s += f.F[1];
      } else for (const f of D.force.list) if (f.foot) s += at(F, f.v[1], u);
      if (u < F.t[0] - 1e-6 || u > F.t[F.n - 1] + 1e-6 || (always && s < 60 && D.force.list.some((f) => f.foot))) force = false;
    }
  }
  return (act ? 2 : 0) + (force ? 1 : 0) + 0.9 * share;
}
function gait(D, K, on, hits, air) {
  const out = [],
    Q = K.legs.length ? K.legs : K.Q;
  for (const s of ["r", "l", ""]) {
    const mine = hits.filter((h) => h.s === s),
      all = mine.map((h) => h.t),
      other = hits.filter((h) => h.s !== s).map((h) => h.t),
      F = on.filter((o) => o.s === s && isFinite(o.a)).map((o) => o.a);
    for (let i = 0; i + 1 < all.length; i++) {
      const a = all[i],
        b = all[i + 1],
        d = b - a;
      if (d < CHOICE.cycle[0] || d > CHOICE.cycle[1] || a < D.t0 - 1e-6 || b > D.t1 + 1e-6) continue;
      if (other.length ? !other.some((t) => t > a + d * CHOICE.other[0] && t < a + d * CHOICE.other[1]) : D.way < 0.4) continue;
      /* a longer cycle with a flight in it is a row of jumps, not a run */
      if (d > CHOICE.run && air.some((f) => f[1] > a && f[0] < b)) continue;
      /* the legs end as they began, and no foot is high in front of the body (a kick) */
      const p = K.idx(a),
        q = K.idx(b);
      let big = 0,
        kick = false;
      const wide = K.feet.every((f) => {
        const x = f.x.subarray(p, q + 1);
        return Math.max(...x) - Math.min(...x) > CHOICE.sweep;
      });
      for (let j = p; j <= q; j++) {
        big = Math.max(big, apart(Q, p, j));
        for (const f of K.feet) if (f.x[j] > 0.1 && K.top[j] - f.y[j] < K.reach * CHOICE.kick) kick = true;
      }
      const alike = big > 0 ? apart(Q, p, q) / big : 1;
      if (kick || !wide || alike > CHOICE.alike) continue;
      out.push({
        kind: "gait",
        s,
        a,
        b,
        alike,
        /* which of its two ends is no measured landing */
        ea: !!mine[i].est,
        eb: !!mine[i + 1].est,
        score: covered(D, a, b, true) + (F.includes(a) ? 0.5 : 0),
      });
    }
  }
  return out.sort((x, y) => x.a - y.a);
}
/* the one movement of all joints together that explains most of what happens (first principal component), from 0 at rest to 1 */
function main(K) {
  const m = K.Q.length,
    n = K.n;
  if (!m) return null;
  const X = K.Q.map((q) => {
      let s = 0;
      for (const v of q.y) s += v;
      s /= n;
      return Float64Array.from(q.y, (v) => (v - s) * q.w);
    }),
    C = X.map((a) =>
      X.map((b) => {
        let s = 0;
        for (let i = 0; i < n; i++) s += a[i] * b[i];
        return s / n;
      }),
    );
  let v = C.map((r, i) => (r[i] === Math.max(...C.map((q, j) => q[j])) ? 1 : 0.01));
  for (let k = 0; k < 80; k++) {
    const u = C.map((r) => r.reduce((s, c, j) => s + c * v[j], 0)),
      l = Math.hypot(...u) || 1;
    v = u.map((x) => x / l);
  }
  const raw = new Float64Array(n);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) raw[i] += X[j][i] * v[j];
  const g = Math.max(1, Math.round(0.03 / K.dt)),
    s = raw.map((_, i) => {
      let a = 0,
        c = 0;
      for (let j = Math.max(0, i - g); j <= Math.min(n - 1, i + g); j++) {
        a += raw[j];
        c++;
      }
      return a / c;
    }),
    o = Float64Array.from(s).sort(),
    lo = o[Math.floor(0.02 * (n - 1))],
    hi = o[Math.ceil(0.98 * (n - 1))],
    R = hi - lo;
  if (R < CHOICE.least) return null;
  /* rest is the side on which the recording starts and ends; if these differ, the side on which the body stays longer */
  const e = Math.max(3, Math.round(n * 0.02)),
    mean = (a, b) => {
      let q = 0;
      for (let i = a; i < b; i++) q += s[i];
      return (q - 0) / (b - a);
    },
    first = (mean(0, e) - lo) / R,
    last = (mean(n - e, n) - lo) / R;
  let up = first < 0.5;
  if (first < 0.5 !== last < 0.5) {
    let a = 0,
      b = 0;
    for (const x of s) (x - lo) / R < 0.25 ? a++ : (x - lo) / R > 0.75 ? b++ : 0;
    up = a >= b;
  }
  return Float64Array.from(s, (x) => (up ? x - lo : hi - x) / R);
}
/* times without any contact: the lowest point of the body is above the floor, and no plate says otherwise */
function flights(D, K, on) {
  const out = [],
    o = Float64Array.from(K.low).sort(),
    floor = o[Math.floor(0.05 * (K.n - 1))];
  let a = -1;
  for (let i = 0; i <= K.n; i++) {
    const air = i < K.n && K.low[i] > floor + CHOICE.flight[0] && !on.some((c) => K.t[i] >= c.a + 0.02 && K.t[i] <= c.b - 0.02);
    if (air && a < 0) a = i;
    if (!air && a >= 0) {
      const T = (i - 1 - a) * K.dt,
        bow = K.top[(a + i - 1) >> 1] - (K.top[a] + K.top[i - 1]) / 2;
      if (T >= CHOICE.flight[1] && bow > (CHOICE.fall * 9.81 * T * T) / 8) out.push([K.t[a], K.t[i - 1]]);
      a = -1;
    }
  }
  return out;
}
/* jumps in a row without a break: one runs from landing to landing */
function row(air) {
  let best = [];
  for (let i = 0; i < air.length; i++) {
    const L = [];
    for (let j = i; j + 1 < air.length; j++) {
      const d = air[j + 1][1] - air[j][1];
      if (d < 0.3 || d > 2 || (L.length && Math.abs(d / (L[0].b - L[0].a) - 1) > 0.3)) break;
      L.push({ kind: "rep", s: "", a: air[j][1], b: air[j + 1][1], jump: true, row: true });
    }
    if (L.length > best.length) best = L;
  }
  return best.length > 1 ? best : [];
}
function repetitions(K, u, air) {
  const n = K.n,
    P = [];
  /* each time the body leaves its resting posture and comes back */
  for (let i = 0, a = -1; i < n; i++) {
    if (a < 0 && u[i] > CHOICE.up) {
      a = i;
      P.push({ i: a, j: n - 1, top: a, open: false });
    }
    if (a >= 0) {
      const p = P[P.length - 1];
      if (u[i] > u[p.top]) p.top = i;
      if (u[i] < CHOICE.down) {
        p.j = i;
        a = -1;
      } else if (i === n - 1) p.open = true;
    }
  }
  if (!P.length) return [];
  /* a jump bends the legs twice, shortly before the flight and shortly after it: this is one movement */
  const fly = (p, q) =>
      air.some((f) => f[1] > K.t[p.top] && f[0] < K.t[q.top] && f[0] - K.t[p.j] < CHOICE.near && K.t[q.i] - f[1] < CHOICE.near),
    L = [];
  for (let k = 0; k < P.length;) {
    let e = k;
    while (e + 1 < P.length && fly(P[e], P[e + 1])) e++;
    L.push({ i: P[k].i, j: P[e].j, tops: P.slice(k, e + 1), jump: e > k });
    k = e + 1;
  }
  const lowest = (a, b) => {
    let m = a;
    for (let i = a; i <= b; i++) if (u[i] < u[m]) m = i;
    return m;
  };
  L.forEach((p, k) => {
    const q = L[k - 1],
      r = L[k + 1],
      a0 = q ? q.j : 0,
      b0 = r ? r.i : n - 1,
      va = lowest(a0, p.i),
      vb = lowest(p.j, b0),
      ta = p.tops[0].top,
      tb = p.tops[p.tops.length - 1].top;
    let a = ta,
      b = tb;
    while (a > va && u[a] > u[va] + CHOICE.edge * (u[ta] - u[va])) a--;
    while (b < vb && u[b] > u[vb] + CHOICE.edge * (u[tb] - u[vb])) b++;
    Object.assign(p, { a: K.t[a], b: K.t[b], va, vb });
    /* cut off by the start or the end of the recording */
    p.cut = (a === 0 && u[0] > CHOICE.down) || (b === n - 1 && u[n - 1] > CHOICE.down);
  });
  /* without a pause in between, one repetition ends where the next one begins */
  for (let k = 0; k + 1 < L.length; k++) {
    const p = L[k],
      q = L[k + 1];
    if (q.a - p.b < 0.15 * Math.min(p.b - p.a, q.b - q.a)) p.b = q.a = K.t[p.vb];
  }
  return L.map((p) => ({ kind: "rep", s: "", a: p.a, b: p.b, jump: !!p.jump, cut: !!p.cut }));
}
/* keeps those that have a likeness among the others: the postures farthest from rest are compared, so the tempo does not matter.
   Lunges to the left and to the right in turn are two such families. */
function alike(K, L) {
  const far = L.map((p) => {
      const a = K.idx(p.a),
        b = K.idx(p.b);
      let m = a;
      for (let i = a; i <= b; i++) if (apart(K.Q, a, i) > apart(K.Q, a, m)) m = i;
      return { m, d: apart(K.Q, a, m) };
    }),
    like = (x, y) => apart(K.Q, x.m, y.m) / ((x.d + y.d) / 2 || 1);
  return L.filter((_, i) => far.some((y, j) => j !== i && like(far[i], y) < CHOICE.same));
}
/* from the first to the last moment at which the body moves */
function moving(K, u) {
  const n = K.n,
    g = Math.max(1, Math.round(0.05 / K.dt)),
    v = Float64Array.from(u, (_, i) => Math.abs(u[Math.min(n - 1, i + g)] - u[Math.max(0, i - g)])),
    /* all joints together: the main movement may rest for a moment while the body still moves, as at the start of a
       recording that was cut out of a walk */
    w = Float64Array.from(u, (_, i) => apart(K.Q, Math.min(n - 1, i + g), Math.max(0, i - g)));
  const most = Math.max(...v),
    mostW = Math.max(...w),
    still = (i) => v[i] < CHOICE.still * most && w[i] < CHOICE.busy * mostW;
  let a = 0,
    b = n - 1;
  while (a < b && still(a)) a++;
  while (b > a && still(b)) b--;
  return { kind: "move", s: "", a: K.t[Math.max(0, a - g)], b: K.t[Math.min(n - 1, b + g)] };
}
/* { on: contacts, hits: landings, list: parts in order of time, best: the one to show first } */
export function parts(D) {
  const on = contacts(D),
    none = { on, hits: [], list: [], best: -1, calm: true },
    K = track(D);
  if (!K || !K.Q.length) return none;
  const hits = strikes(D, K, on),
    air = flights(D, K, on);
  let list = gait(D, K, on, hits, air);
  if (!list.length) list = row(air).map((p) => ({ ...p, score: covered(D, p.a, p.b, false) }));
  const u = list.length ? null : main(K);
  if (u) {
    const whole = repetitions(K, u, air).filter((p) => !p.cut),
      length = whole.map((p) => p.b - p.a).sort((a, b) => a - b),
      mid = length[length.length >> 1],
      even = whole.filter((p) => {
        const d = p.b - p.a;
        return d > CHOICE.brief && d < mid * CHOICE.tempo && d > mid / CHOICE.tempo;
      }),
      same = even.length > 1 ? alike(K, even) : [];
    if (same.length > 1 && same.length >= whole.length * CHOICE.most)
      list = same.map((p) => ({ ...p, score: covered(D, p.a, p.b, !p.jump) }));
    else {
      const m = moving(K, u);
      list = m.b - m.a < 0.9 * (D.t1 - D.t0) ? [{ ...m, score: 3 }] : [];
    }
  }
  /* the best covered one; among equals the one in the middle */
  const top = Math.max(...list.map((p) => p.score)),
    same = list.map((p, i) => i).filter((i) => list[i].score === top);
  return {
    track: K,
    calm: !list.length && !u,
    on,
    hits: hits.filter((h) => !h.first || list.some((p) => p.a === h.t)),
    list,
    best: list.length ? same[Math.floor((same.length - 1) / 2)] : -1,
  };
}
/* how far the body has moved between a and b, as a share from 0 to 1: all joint angles together, and the pelvis, where 1 cm
   counts as one degree. A small part of it is time, so that a pause keeps some room. */
export function pace(K, a, b) {
  const N = 120,
    c = new Float64Array(N + 1),
    get = (y, t) => {
      const x = between((t - K.t[0]) / K.dt, 0, K.n - 1),
        i = Math.min(K.n - 2, Math.floor(x));
      return y[i] + (y[i + 1] - y[i]) * (x - i);
    },
    row = (t) => [...K.Q.map((q) => get(q.y, t) * q.w), 100 * get(K.top, t), 100 * get(K.rx, t), 100 * get(K.rz, t)];
  let was = row(a);
  for (let i = 1; i <= N; i++) {
    const now = row(a + ((b - a) * i) / N);
    c[i] = c[i - 1] + Math.hypot(...now.map((v, j) => v - was[j]));
    was = now;
  }
  const all = c[N];
  for (let i = 0; i <= N; i++) c[i] = 0.85 * (all ? c[i] / all : i / N) + (0.15 * i) / N;
  return {
    /* share at a moment, and the moment of a share */
    share(t) {
      const x = between((t - a) / (b - a), 0, 1) * N,
        i = Math.min(N - 1, Math.floor(x));
      return c[i] + (c[i + 1] - c[i]) * (x - i);
    },
    when(s) {
      let i = 0;
      while (i < N - 1 && c[i + 1] < s) i++;
      const d = c[i + 1] - c[i];
      return a + ((b - a) * (i + (d > 0 ? between((s - c[i]) / d, 0, 1) : 0))) / N;
    },
  };
}
/* what the chosen part is called: under the time strip, in a caption, under an axis */
/* which ends of a gait cycle are no measured landings: "", "start", "end" or "start and end" */
export const guessed = (p) => (p && p.kind === "gait" ? [p.ea && "start", p.eb && "end"].filter(Boolean).join(" and ") : "");
export function called(p) {
  const side = p ? { r: "right ", l: "left " }[p.s] || "" : "",
    of = p && p.n > 1 ? `${p.i} of ${p.n}` : "";
  if (p && p.kind === "gait")
    return {
      name: side + "gait cycle" + (of ? ", " + of : ""),
      thing: "gait cycle",
      text: `one ${side}gait cycle`,
      axis: `Gait cycle (%), from one ${side}foot contact to the next`,
      short: "Gait cycle (%)",
    };
  if (p && p.kind === "rep") {
    const w = p.jump ? "jump" : "repetition";
    return {
      name: w + " " + of,
      thing: w,
      text: `${w} ${of}`,
      axis: p.row ? "Jump (%), from one landing to the next" : p.jump ? "Jump (%)" : "Repetition (%)",
      short: p.jump ? "Jump (%)" : "Repetition (%)",
    };
  }
  return {
    name: p ? "whole movement" : "",
    thing: "moving part",
    text: "the movement",
    axis: "Movement (%)",
    short: "Movement (%)",
  };
}

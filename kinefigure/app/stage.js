/* The plate: many moments of a movement in one picture. And what all layouts share: which colour a muscle gets, how much room
   a body takes, which moments are drawn, and the ground force. */
import { camera } from "./gl.js";
import { xp, add, mulS, dot, sub } from "./osim.js";
import { at } from "./files.js";
import { base, sideOf } from "./names.js";
import { PT, nice, above, valueAt, ticks, fmt, arrow, key, drawNames, drawTags, tens, unit } from "./marks.js";
import { wideOf } from "./paint.js";
export { nice, ticks, fmt };
/* which numbers colour the muscles, and what counts as the darkest colour. Without a motion there is no moment, and so no value.
   force: true for forces, also for very small ones; word: what the numbers are */
export function shades(D, o) {
  const A = !D.motion ? null : o.by === "activation" ? D.act : o.by === "force" ? D.mforce : null,
    force = o.by === "force",
    word = !A ? "" : force ? A.holds.words || "muscle force" : "activation";
  if (!A) return null;
  /* the scale ends at a round number, and the colours with it */
  const max = force ? above(A.max) : 1,
    k = tens(max);
  return {
    A,
    force,
    word,
    max,
    k,
    t: force ? `${word[0].toUpperCase() + word.slice(1)} in the model (${unit("N", k)})` : "Muscle activation in the model",
  };
}
/* the numbers of the bands of all active muscles. They are data of their own and stay, whatever colours the bodies */
export const bandsOf = (D, o) => shades(D, o) || shades(D, { by: D.act ? "activation" : "force" });
/* the muscles without a value, although the file holds others: in all of the shown time, or in a part of it */
export const without = (D, o, S) => {
  const all = [],
    some = [];
  if (S)
    for (const m of D.model.muscles) {
      if (o.only && o.only.length && !o.only.includes(base(m.n))) continue;
      const c = S.A.map[m.n],
        T = S.A.T;
      let n = 0,
        k = 0;
      if (c)
        for (let i = 0; i < T.n; i++)
          if (T.t[i] >= D.range[0] - 1e-6 && T.t[i] <= D.range[1] + 1e-6) {
            n++;
            if (!isFinite(T.c[c][i])) k++;
          }
      if (!c || (n && k === n)) all.push(m);
      else if (k) some.push(m);
    }
  return { all, some };
};
/* true if a muscle that is drawn has no value in the shown time, or in a part of it */
const lackMemo = new Map();
export const lacks = (D, o, S) => {
  if (!S || !o.muscles) return false;
  const k = [D.uid, D.range[0], D.range[1], S.A.n, (o.only || []).join()].join("|");
  if (!lackMemo.has(k)) {
    if (lackMemo.size > 40) lackMemo.clear();
    const w = without(D, o, S),
      T = S.A.T;
    /* also where the file with the values begins later or ends earlier than the shown time */
    lackMemo.set(k, w.all.length + w.some.length > 0 || T.t[0] > D.range[0] + 1e-6 || T.t[T.n - 1] < D.range[1] - 1e-6);
  }
  return lackMemo.get(k);
};
export const colourOf = (D, o, L) => {
  const only = o.only && o.only.length ? new Set(o.only) : null,
    S = shades(D, o);
  return (t) => (m) => {
    if (only && !only.has(base(m.n))) return L.neu;
    if (!S) return L.mid;
    const c = S.A.map[m.n],
      v = c ? valueAt(S.A.T, c, t) : NaN;
    /* a muscle without a value must not look like one with the value 0 */
    return isFinite(v) ? L.sc(v / S.max) : L.mid;
  };
};
/* how active each muscle is, from 0 to 1. none: what counts for a muscle without a value */
export const workOf = (D, o, none = 0) => {
  const only = o.only && o.only.length ? new Set(o.only) : null,
    S = shades(D, o);
  return (t) => (m) => {
    if (only && !only.has(base(m.n))) return 0;
    if (!S) return none;
    const c = S.A.map[m.n],
      v = c ? valueAt(S.A.T, c, t) : NaN;
    return isFinite(v) ? Math.max(0, Math.min(1, v / S.max)) : none;
  };
};
/* how active all muscles together are at a moment: activation squared, large muscles count more */
export const effortOf = (D, o) => {
  const w = workOf(D, o);
  return (t) => {
    const f = w(t);
    return D.model.muscles.reduce((s, m) => s + f(m) ** 2 * Math.cbrt(m.F * m.lo || 0), 0);
  };
};
/* Which pose lies in front where poses overlap: in a view at an angle the nearer one. From the side all are about equally far from the eye;
   there it is the one whose muscles are more active, so that the pose that matters most is seen whole; without values the later one.
   In a plate with all poses on top of each other it is always the later one, which gives them an even rhythm. ps: middle of each body; row: they stand in a row that has no depth.
   up: the place of each pose from behind (0) to front, by: the rule, for the caption */
export function front(D, o, ts, ps, cam, row = false) {
  const z = ps.map((p) => dot(cam.dir, p)),
    x = ps.map((p) => dot(cam.V.x, p)),
    span = (l) => Math.max(...l) - Math.min(...l),
    by =
      !row && span(z) > 0.3 * D.tall && span(z) > 0.25 * span(x)
        ? "near"
        : o.muscles && D.model.muscles.length && shades(D, o) && (row || o.spread > 0.3) && ts.some((t) => effortOf(D, o)(t) > 0)
          ? "work"
          : "late",
    k = by === "near" ? z : by === "work" ? ts.map(effortOf(D, o)) : ts,
    up = [];
  ts.map((_, i) => i)
    .sort((a, b) => k[a] - k[b] || a - b)
    .forEach((i, n) => (up[i] = n));
  return { up, by };
}
export const thickOf = (o) => {
  const only = o.only && o.only.length ? new Set(o.only) : null;
  return only ? (m) => (only.has(base(m.n)) ? o.size : 0) : o.size;
};
/* the part of the picture that one body fills, in fractions of the whole view */
export function windowOf(D, P, cam, sh, pad) {
  let a = 1e9,
    b = -1e9,
    c = 1e9,
    d = -1e9;
  for (const x of D.body.box) {
    const n = D.body.names[x.body];
    if (D.body.off.has(n) || n === "ground") continue;
    const T = P.B[n];
    if (T)
      for (const q of x.c) {
        const s = cam.project(add(xp(T, q), sh));
        if (s[0] < a) a = s[0];
        if (s[0] > b) b = s[0];
        if (s[1] < c) c = s[1];
        if (s[1] > d) d = s[1];
      }
  }
  if (a > b) return [0.4, 0.6, 0.4, 0.6];
  const p = pad / cam.h;
  return [a - p / cam.aspect, b + p / cam.aspect, c - p, d + p];
}
/* the same, large enough for the shadow on the ground as well */
export function withShadow(D, P, cam, sh, L, w) {
  if (!(L.ground > 0)) return w;
  const r = (P.radius + 0.14) * (L.reach || 1.05),
    o = w.slice();
  for (let k = 0; k < 16; k++) {
    const t = (Math.PI * k) / 8,
      q = cam.project(add([P.centre[0] + r * Math.cos(t), D.floor, P.centre[2] + r * Math.sin(t)], sh));
    o[0] = Math.min(o[0], q[0]);
    o[1] = Math.max(o[1], q[0]);
    o[2] = Math.min(o[2], q[1]);
    o[3] = Math.max(o[3], q[1]);
  }
  return o;
}
export const inside = (w) => w.map((v) => Math.max(0, Math.min(1, v)));
/* the leg that the picture is about: chosen by the person, or the only one with values of muscles, or the leg of the gait cycle, or the one
   that carries the body alone, or the right one. It does not depend on the direction of view: a foot keeps its colour while the body turns. */
export const mainSide = (D, o) =>
  o.side === "r" || o.side === "l" ? o.side : D.only() || (D.now && D.now.kind === "gait" && D.now.s) || D.alone() || "r";
/* zoom and shift: the same picture through a smaller window. px and py: how far its centre moved, in parts of the whole picture */
export function through(cam, o) {
  const z = o.zoom || 1,
    x = (o.px || 0) * cam.h * cam.aspect,
    y = (o.py || 0) * cam.h,
    V = cam.V;
  return { h: cam.h / z, at: [0, 1, 2].map((k) => cam.at[k] + V.x[k] * x - V.y[k] * y) };
}
/* the sides that carry any force in the part that is shown */
export function loaded(D) {
  const [a, b] = D.range,
    k = a + "_" + b,
    s = new Set();
  if (D.sided && D.sided.k === k) return D.sided.s;
  if (D.force) for (let i = 0; i <= 150; i++) for (const f of D.forcesAt(a + ((b - a) * i) / 150)) s.add(f.s);
  return (D.sided = { k, s: [...s] }).s;
}
/* Under a small force a plate cannot tell well where the force acts. The lines between the poses are drawn from a fifth of the body
   weight on (our own choice). The arrow of a pose is always drawn. */
export const least = (D) => Math.max(20, 0.2 * 9.81 * (D.model.mass || 0));
export const firm = (D, t) => {
  const m = least(D);
  return D.forcesAt(t).filter((f) => !f.foot || Math.hypot(...f.F) >= m);
};
/* how active the muscle is that is seen at a place of the page; -1 where there is none. who: from Press.who */
export function onTop(D, o, lay, who) {
  const w = workOf(D, o),
    A = lay.tiles.map((T) => {
      const f = w(T.t);
      return D.model.muscles.map((m) => f(m));
    });
  return (x, y) => {
    const i = Math.floor((x / lay.W) * who.w),
      j = Math.floor((y / lay.H) * who.h);
    if (i < 0 || j < 0 || i >= who.w || j >= who.h) return -1;
    const n = j * who.w + i,
      m = who.id[n];
    return m && who.flesh[n] ? (A[who.pose[n] - 1][m - 1] ?? 0) : -1;
  };
}
/* how often a force line is drawn: every 10 ms, and less often in long recordings */
export const stepOf = (d) => [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 30, 60].find((s) => d / s <= 170) || 120;
/* contact bars say something only where a foot comes down or leaves the ground */
export const lands = (D) =>
  D.steps.on.some((c) => (c.b > D.range[0] && c.b < D.range[1]) || (c.a > D.range[0] && c.a < D.range[1]));
/* moments at which something happens: a foot lands or leaves, the body is lowest or highest, the force is largest */
export function events(D) {
  const [a, b] = D.range,
    k = a + "_" + b + "_" + D.steps.on.length;
  /* asked for often, calculated once for every part of the recording */
  if (!D.evs || D.evs.k !== k) D.evs = { k, E: happen(D) };
  return D.evs.E.slice();
}
function happen(D) {
  const [a, b] = D.range,
    d = b - a,
    E = [],
    leg = { r: "right", l: "left" },
    /* k: the words under a pose; say: the same for the caption, where they are different */
    put = (t, k, w, say = k) => t > a + 1e-6 && t < b - 1e-6 && E.push({ t, k, w, say });
  for (const c of D.steps.on) {
    const s = leg[c.s] ? leg[c.s] + " foot" : "foot";
    put(c.a, cap(s) + " lands", 2.2);
    put(c.b, cap(s) + " leaves", 2);
  }
  if (D.motion && d > 0) {
    const N = 160,
      T = (i) => a + (d * i) / N,
      /* the true centre of mass; a model without masses has none, and then nothing is said about it */
      /* and a model that is fixed to the ground (an arm on a still trunk) has no rise and fall to speak of */
      massy = D.model.mass > 0 && D.floats().size > 0,
      y = [...Array(N + 1)].map((_, i) => (massy ? D.com(D.pose(T(i), true))[1] : 0)),
      /* the whole force from the ground: the forces on all feet added as vectors */
      f = [...Array(N + 1)].map((_, i) =>
        Math.hypot(...D.forcesAt(T(i)).reduce((q, x) => (x.foot ? [q[0] + x.F[0], q[1] + x.F[1], q[2] + x.F[2]] : q), [0, 0, 0])),
      ),
      span = Math.max(...y) - Math.min(...y);
    /* time in the air: before it and after it the body has a lowest point of its own */
    const on = D.steps.on.slice().sort((p, q) => p.a - q.a);
    let air = null,
      end = on.length ? on[0].b : b;
    for (const c of on) {
      if (c.a > end + 0.02 && end > a && c.a < b) air = air || [end, c.a];
      end = Math.max(end, c.b);
    }
    /* only the truly lowest and highest point is called so */
    const lowest = (i, s) => {
      const top = (u, v) => y.every((x, j) => T(j) < u || T(j) > v || (y[i] - x) * s >= -1e-9);
      if (s < 0 && air && T(i) < air[0] && top(a, air[0])) return "Centre of mass lowest before take-off";
      if (s < 0 && air && T(i) > air[1] && top(air[1], b)) return "Centre of mass lowest after landing";
      return top(a, b)
        ? "Centre of mass " + (s < 0 ? "lowest" : "highest")
        : "Centre of mass at a " + (s < 0 ? "low" : "high") + " point";
    };
    /* a highest or lowest point counts if the body moved at least a third of the whole way up or down on both sides of it */
    const peak = (s, w) => {
      for (let i = 1; i < N; i++) {
        let l = 0,
          r = 0;
        for (let j = i - 1; j >= 0 && (y[j] - y[i]) * s < 0; j--) l = Math.max(l, (y[i] - y[j]) * s);
        for (let j = i + 1; j <= N && (y[j] - y[i]) * s <= 0; j++) r = Math.max(r, (y[i] - y[j]) * s);
        const ok = l > span / 3 && r > span / 3;
        if (ok) put(T(i), lowest(i, s), w + (f[i] < 20 ? 2 : 0));
      }
    };
    /* a foot that swings far faster than the other one, as in a kick: its own moments say more than those of the centre of mass */
    const kick = D.now && D.now.kind === "gait" ? null : swing(D, N, T);
    if (kick) {
      put(T(kick.far), cap(leg[kick.s]) + " foot farthest forward", 5);
      put(T(kick.fast), cap(leg[kick.s]) + " foot fastest", 4.5);
    }
    if (massy && span > 0.03 * D.tall) {
      peak(1, kick ? 0.6 : 3);
      peak(-1, kick ? 0.6 : 3);
    }
    const top = Math.max(...f);
    if (top > 50) put(T(f.indexOf(top)), "Largest force", 1, "Largest total ground reaction force");
    /* the moment at which the muscles are most active: activation squared, large muscles count more */
    const A = D.act || D.mforce;
    if (A) {
      const big = D.model.muscles
          .filter((m) => A.map[m.n])
          .map((m) => [A.map[m.n], Math.cbrt(m.F * m.lo) / (D.act ? 1 : A.max ** 2)]),
        w = [...Array(N + 1)].map((_, i) => big.reduce((q, [c, k]) => q + (valueAt(A.T, c, T(i)) || 0) ** 2 * k, 0));
      put(T(w.indexOf(Math.max(...w))), "", 3.5, D.act ? "Muscles most active" : "Muscle forces largest");
    }
  }
  return E.sort((p, q) => p.t - q.t);
}
function swing(D, N, T) {
  const ps = [...Array(N + 1)].map((_, i) => D.pose(T(i), true)),
    dt = T(1) - T(0),
    l = ["r", "l"].map((s) => {
      const n = Object.keys(D.model.bodies).find((x) => /^(calcn|foot|toes)$/i.test(base(x)) && sideOf(x) === s);
      if (!n) return null;
      let top = 0,
        fast = 0;
      for (let i = 1; i < N; i++) {
        const v = Math.hypot(...sub(ps[i + 1].B[n].p, ps[i - 1].B[n].p)) / (2 * dt);
        if (v > top) {
          top = v;
          fast = i;
        }
      }
      return { s, n, top, fast };
    });
  if (l.some((x) => !x)) return null;
  const [q, r] = l.sort((a, b) => b.top - a.top);
  if (!(q.top > 3 && q.top > 2.2 * r.top) || D.forcesAt(T(q.fast)).some((f) => f.s === q.s)) return null;
  /* farthest forward: ahead of the pelvis, at any moment after the fastest one */
  const ahead = (i) => dot(sub(ps[i].B[q.n].p, ps[i].B[D.root].p), D.fwd);
  let far = q.fast;
  for (let i = q.fast + 1; i <= N; i++) if (ahead(i) > ahead(far)) far = i;
  return { ...q, far };
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
/* poses at the events: the most telling ones first, then more where the gaps are largest. fits(t, u) says whether two poses can stand
   beside each other; without it they are kept gap seconds apart. */
export function eventful(D, n, gap, fits) {
  const [a, b] = D.range,
    leg = { r: "Right foot", l: "Left foot" },
    /* a gait cycle begins and ends with the same foot on the ground */
    land = (t) => (D.now && D.now.kind === "gait" ? D.now : D.steps.on.find((c) => Math.abs(c.a - t) < 0.015 && leg[c.s])),
    /* an end of the cycle for which no force was measured says so */
    guess = (t) => D.now && D.now.kind === "gait" && ((t === a && D.now.ea) || (t === b && D.now.eb)),
    name = (t) => (land(t) && leg[land(t).s] ? leg[land(t).s] + " lands" + (guess(t) ? " (estimated)" : "") : ""),
    T = [
      { t: a, k: name(a) },
      { t: b, k: name(b) },
    ],
    free = (t, w) => {
      if (!fits) return T.every((x) => Math.abs(x.t - t) >= gap * (w > 4 ? 0.55 : 0.999));
      const l = T.filter((x) => x.t < t).pop(),
        r = T.find((x) => x.t > t);
      return !T.some((x) => x.t === t) && (!l || fits(l.t, t)) && (!r || fits(t, r.t));
    },
    add = (e) => {
      T.push(e);
      T.sort((p, q) => p.t - q.t);
    };
  for (const e of events(D).sort((p, q) => q.w - p.w || p.t - q.t)) if (T.length < n && free(e.t, e.w)) add(e);
  while (T.length < n) {
    /* the gap with the most movement in it comes first (long gaps count a little more): its middle by movement, or by time, wherever a
       pose finds room */
    const w = b > a ? D.pace() : null,
      g = T.slice(1)
        .map((x, i) => {
          const l = T[i].t,
            mid = (l + x.t) / 2;
          return w
            ? {
                d: x.t - l,
                m: w.share(x.t) - w.share(l) + (0.7 * (x.t - l)) / (b - a),
                at: [w.when((w.share(l) + w.share(x.t)) / 2), mid],
              }
            : { d: x.t - l, m: x.t - l, at: [mid] };
        })
        .sort((p, q) => q.m - p.m),
      ok = (x) => x.at.find((t) => (fits ? free(t, 0) : x.d >= 2 * gap * 0.98 && free(t, 0)));
    const at = g.map(ok).find((t) => t !== undefined);
    if (at === undefined) break;
    add({ t: at, k: "" });
  }
  return T;
}
/* which moments are drawn: the same time apart, the same movement apart, or chosen by hand (as shares of the shown time) */
export function moments(D, o, n) {
  const [a, b] = D.range;
  if (!(b > a)) return [a];
  if (n < 2) return [Math.max(a, Math.min(b, o.at ?? (a + b) / 2))];
  if (o.pace === "event") return eventful(D, n, o.gap || (b - a) / (n - 1) / 3.4).map((e) => e.t);
  const p = o.pace === "move" ? D.pace() : null;
  return [...Array(n)].map((_, i) =>
    o.pace === "own" && o.own && o.own.length === n
      ? a + (b - a) * o.own[i]
      : p
        ? p.when(i / (n - 1))
        : a + ((b - a) * i) / (n - 1),
  );
}
/* every pose gets the room it needs: from its middle to its front, and from the next one's back to its middle. x: the direction of
   the page. sum: how far the poses must be shifted; l and r: what the first and the last pose need on the outside */
export function elbow(D, ts, x) {
  const ex = ts.map((t) => {
      const P = D.pose(t),
        m = dot(P.B[D.root].p, x),
        q = [P.lo, P.hi].flatMap((u) => [P.lo, P.hi].map((v) => u[0] * x[0] + v[2] * x[2]));
      return { m, l: m - Math.min(...q), r: Math.max(...q) - m };
    }),
    sum = [0];
  for (let i = 1; i < ex.length; i++)
    sum.push(sum[i - 1] + Math.max(0.25 * D.wide, ex[i - 1].r + ex[i].l - (ex[i].m - ex[i - 1].m)));
  return { sum, l: ex[0].l, r: ex[ex.length - 1].r, go: ex[ex.length - 1].m - ex[0].m };
}
/* where a moment stands between the first pose (0) and the last one (1), when the poses are pulled apart */
function along(D, o, ts, x) {
  const [a, b] = D.range;
  if (!(b > a) || ts.length < 2) return () => 0;
  if (o.pace === "move" && D.pace()) return (t) => D.pace().share(t);
  if ((o.pace === "own" && ts.length > 1 && o.own && o.own.length === ts.length) || o.pace === "event") {
    const { sum } = elbow(D, ts, x),
      all = sum[sum.length - 1] || 1;
    return (t) => {
      let i = 0;
      while (i < ts.length - 2 && ts[i + 1] < t) i++;
      return (sum[i] + ((t - ts[i]) / Math.max(1e-6, ts[i + 1] - ts[i])) * (sum[i + 1] - sum[i])) / all;
    };
  }
  return (t) => (t - a) / (b - a);
}
/* the ground force between the poses: a hairline every 10 ms, and one line through all their tips. Returns that line. */
export function fan(p, D, o, L, pt, kF, main) {
  if (!o.lines || !D.force || p.solid) return [];
  const [a, b] = D.range,
    dt = stepOf(b - a),
    N = Math.round((b - a) / dt),
    end = (o.upto ?? 1e9) + 1e-9,
    lw = L.id === "line" ? 0.8 : 1,
    /* points of the curve between two hairlines: about every 4 ms, so that no peak loses its shape */
    c = Math.max(2, Math.ceil(240 / Math.max(1, N)), Math.min(Math.ceil(dt / 0.004), Math.floor(2400 / Math.max(1, N)))),
    M = N * c,
    now = new Map(),
    runs = [];
  /* pieces of time in which a foot presses hard enough; a single moment is no piece */
  for (let i = 0; i <= M; i++) {
    const t = a + (i * dt) / c;
    if (t > end || t > b + 1e-9) break;
    const F = firm(D, t);
    /* every force has its own line: a hand and a foot of one side can carry at the same time */
    for (const k of now.keys()) if (!F.some((f) => f.k === k)) now.delete(k);
    for (const f of F) {
      if (!now.has(f.k)) {
        const r = { s: f.s, p: [] };
        now.set(f.k, r);
        runs.push(r);
      }
      now.get(f.k).p.push({ i, foot: pt(f.P, t), tip: pt(add(f.P, mulS(f.F, kF)), t) });
    }
  }
  /* a foot that lands just before the end would leave a loose stroke of a few milliseconds: its arrow says it already */
  const good = runs.filter((r) => r.p.length > 2 * c);
  for (const r of good)
    for (const q of r.p)
      if (q.i % c === 0)
        p.line([q.foot, q.tip], {
          w: 0.4 * lw,
          c: r.s === main || !r.s ? L.force : L.force2,
          a: L.id === "black" ? 0.62 : 0.55,
        });
  return good.map((r) => {
    const q = { w: 1.35 * lw, c: r.s === main || !r.s ? L.force : L.force2, cap: "round" },
      l = r.p.map((x) => x.tip);
    p.line(l, q);
    return [l, q];
  });
}
/* the line through the tips once more, in front of the bodies: as strong as before over bones and resting muscles, thin over active
   ones, like the arrows, so that it is never cut and no colour is lost. Very short pieces take on the strength of their neighbours. */
export function crossing(p, tips, act) {
  for (const [r, q] of tips) {
    const runs = [];
    for (let i = 0; i < r.length - 1; i++) {
      const [x0, y0] = r[i],
        [x1, y1] = r[i + 1],
        n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.7));
      for (let j = i ? 1 : 0; j <= n; j++) {
        const x = x0 + ((x1 - x0) * j) / n,
          y = y0 + ((y1 - y0) * j) / n,
          free = act(x, y) < 0.25,
          last = runs[runs.length - 1];
        if (last && last.free === free) last.p.push([x, y]);
        else runs.push({ free, p: [...(last ? [last.p[last.p.length - 1]] : []), [x, y]] });
      }
    }
    const long = (l) => l.p.reduce((s, c, i) => s + (i ? Math.hypot(c[0] - l.p[i - 1][0], c[1] - l.p[i - 1][1]) : 0), 0),
      take = (f) => {
        for (const l of runs) if (f(l, long(l))) l.free = !l.free;
        for (let i = 1; i < runs.length;)
          if (runs[i].free === runs[i - 1].free) {
            runs[i - 1].p.push(...runs[i].p.slice(1));
            runs.splice(i, 1);
          } else i++;
      };
    take((l, d) => !l.free && d < 1.2);
    take((l, d) => l.free && d < 6 && runs.length > 1);
    for (const l of runs) if (l.p.length > 1) p.line(l.p, l.free ? q : { ...q, w: q.w * 0.42 });
  }
}
/* light traces: the way of the joint centres, with a dot every 20 ms, as on Marey's geometric plates */
export function traces(p, D, o, L, pt, main, { from, to, fade, w = 0.7 } = {}) {
  const J = D.lights(),
    a = from ?? D.range[0],
    b = Math.min(to ?? D.range[1], (o.upto ?? 1e9) + 1e-9);
  if (!(b > a)) return;
  const dt = 0.005 * Math.max(1, Math.ceil((b - a) / 3)),
    n = Math.max(2, Math.round((b - a) / dt));
  for (const j of J) {
    const near = !j.s || j.s === main,
      Q = [...Array(n + 1)].map((_, i) => {
        const t = a + ((b - a) * i) / n;
        return pt(j.at(D.pose(t, true)), t);
      }),
      c = near ? L.ink : L.soft;
    if (fade) {
      for (let i = 0; i < n; i++) p.line([Q[i], Q[i + 1]], { w, c, a: (near ? 0.9 : 0.6) * ((i + 1) / n) ** 1.6, cap: "round" });
    } else {
      p.line(Q, { w: near ? w : w * 0.8, c, a: near ? 0.75 : 0.5 });
      for (let i = 0; i <= n; i += 4) p.dot(...Q[i], near ? 0.42 : 0.34, { c });
    }
  }
}
/* stick figures: a thin one at every step, a strong one at every fifth. The step is a round number for about n figures. */
const RHYTHM = [0.005, 0.01, 0.02, 0.04, 0.05, 0.1, 0.2, 0.4, 0.5, 1, 2, 4, 5, 10, 20];
export function rhythm(D, n) {
  const d = D.range[1] - D.range[0];
  if (!(d > 0)) return 0;
  return RHYTHM.reduce((p, s) => (Math.abs(Math.log(d / s / n)) < Math.abs(Math.log(d / p / n)) ? s : p));
}
/* ---------- the plate: many moments in one picture */
export function plate(D, o0, L) {
  const main = mainSide(D, o0),
    beat = o0.sticks && D.motion && D.chrono(D.range[0], main || "r") ? rhythm(D, o0.n) : 0,
    /* sticks stand in time, at even steps */
    o = beat ? { ...o0, pace: "time" } : o0;
  const A = o.ratio,
    W = A >= 1.4 ? 320 : A >= 1.2 ? 280 : A >= 0.9 ? 240 : 200,
    H = W / A,
    q = o.text || 1,
    LT = 12 * q,
    [a, b] = D.range,
    n = b > a ? o.n : 1,
    ts = beat ? [...Array(Math.floor((b - a) / beat + 1e-6) + 1)].map((_, i) => a + i * beat) : moments(D, o, n),
    az = o.az + D.az0,
    ref = camera({ az, el: o.el, at: [0, 0, 0], h: 1, persp: 0 }, 1),
    V = ref.V,
    one = ts.length === 1,
    /* pulled apart, the poses follow the way of the body, and on a treadmill its nose; all else reads from left to right */
    way = dot(sub(D.pose(b, true).B[D.root].p, D.pose(a, true).B[D.root].p), V.x),
    walks = D.parts && D.parts.some((p) => p.kind === "gait"),
    dir = Math.abs(way) > 0.15 * D.tall ? Math.sign(way) : walks && dot(D.fwd, V.x) < -0.05 ? -1 : 1,
    on = along(D, o, ts, mulS(V.x, dir)),
    sh = (t) => mulS(V.x, o.spread ? dir * o.spread * on(t) : 0),
    Ps = ts.map((t) => D.pose(t));
  let u0 = 1e9,
    u1 = -1e9,
    v0 = 1e9,
    v1 = -1e9;
  Ps.forEach((P, i) => {
    const w = windowOf(D, P, ref, sh(ts[i]), 0.02);
    u0 = Math.min(u0, w[0]);
    u1 = Math.max(u1, w[1]);
    v0 = Math.min(v0, w[2]);
    v1 = Math.max(v1, w[3]);
  });
  const flat = Math.abs(o.el) < 4,
    /* towards the eye, across the way, on the floor: where the numbers of the time track stand in a view at an angle */
    near = (() => {
      const c = (i) => add(D.centre(Ps[i]), sh(ts[i])),
        w = sub(c(ts.length - 1), c(0)),
        d = ref.dir,
        k = (d[0] * w[0] + d[2] * w[2]) / (w[0] * w[0] + w[2] * w[2] || 1),
        n = [d[0] - k * w[0], 0, d[2] - k * w[2]];
      return mulS(n, (0.3 * D.tall) / (Math.hypot(...n) || 1));
    })(),
    moves = b > a,
    apart = moves && (o.spread > 0.02 || !!beat),
    ruled = o.ruler && moves && !one,
    level = ruled && flat,
    S = o.muscles && !o.sticks && D.model.muscles.length ? shades(D, o) : null,
    forced = o.lines && D.force,
    keyed = o.legend && (S || forced),
    em = LT * PT * 0.52,
    named = one && o.names && !o.sticks && o.muscles && (o.zoom || 1) < 1.01,
    mmV = H * 0.045,
    both = forced && loaded(D).filter((x) => x === "r" || x === "l").length > 1,
    feet = forced && D.force.list.every((f) => f.foot),
    lone = forced && !both && loaded(D).find((x) => x === "r" || x === "l"),
    word = { r: "right", l: "left" },
    said = feet ? "Ground reaction force" + (lone ? `, ${word[lone]} foot` : "") : "Force",
    how = (n) => `Arrow: ${n} N`,
    step = stepOf(b - a),
    st = beat ? 5 * beat : [0.05, 0.1, 0.2, 0.5, 1, 2, 5].find((s) => (b - a) / s <= 32) || 10,
    ms = (s) => (s < 0.1 ? Math.round(s * 1000) + " ms" : s + " s"),
    /* the length of the force scale: the largest round number whose arrow fits under the ground line */
    down = (mm) => [5, 2, 1].map((m) => m * 10 ** Math.floor(Math.log10(Math.max(1, mm)))).find((v) => v <= mm) || 1,
    room = H * 0.115,
    Fs0 = (h) => down((room * h * D.maxForce()) / (o.fl * H)),
    /* the letters under the name of the force: smaller and grey */
    tiny = q > 1.5 ? LT * 0.92 : LT * 0.8,
    tells = (n) =>
      [
        how(n),
        beat && q < 1.5
          ? `${L.id === "black" ? "White" : "Black"}: ${word[main] || "right"} leg, ${word[main] || "right"} arm, trunk`
          : "",
        beat && q < 1.5 ? `Strong: every ${ms(st)}   Thin: every ${ms(beat)}` : "",
        !one && !beat && q < 1.5 ? "Thin lines: every " + ms(step) : "",
        ruled && flat && apart && !beat && q < 1.5 ? "Marks: every " + ms(st) : "",
      ]
        .filter(Boolean)
        .join("   "),
    /* where both do not fit beside each other, the colour scale gets a row of its own */
    scaleW = (W < 260 ? 30 : 42) * Math.sqrt(q),
    stacked =
      keyed &&
      S &&
      forced &&
      W <
        12.5 +
          Math.max(
            wideOf(said, { pt: LT }) + (both && q < 1.5 ? 17.8 + wideOf("rightright", { pt: LT }) : 0),
            wideOf(tells(200), { pt: tiny }),
          ) +
          7 +
          wideOf(S.t + "00", { pt: LT }) +
          LT * PT * 1.8 +
          scaleW +
          8;
  if (!flat && ruled && apart)
    Ps.forEach((P, i) => {
      const r = D.centre(P);
      v1 = Math.max(v1, ref.project(add(add([r[0], D.floor, r[2]], near), sh(ts[i])))[1]);
    });
  /* the scales stand beside the ruler where there is room for both, otherwise below it */
  const plan = (row) => {
    const timed = ruled || (one && moves && o.ruler),
      foot = (timed ? 5 + 9 * q : 5) + (keyed && !row ? (timed ? 9.5 * q : 4 + 7 * q) + (stacked ? 8.5 * q : 0) : 0),
      hv = (v1 - v0) / (1 - (foot + mmV) / H),
      hu = ((u1 - u0) * (named ? 2.7 : flat ? 1.05 : 1.16)) / A,
      h = Math.max(hv, hu),
      uc = (u0 + u1) / 2 - 0.5,
      slack = h - (v1 - v0) - ((foot + mmV) / H) * h,
      vb = v1 + (foot / H) * h + Math.max(0, slack) * 0.45,
      vc = vb - h / 2 - 0.5,
      cen = [0, 1, 2].map((k) => V.x[k] * uc - V.y[k] * vc),
      whole = camera({ az, el: o.el, at: cen, h, persp: 0 }, A),
      see = through(whole, o),
      cam = camera({ az, el: o.el, at: see.at, h: see.h, persp: 0 }, A);
    let xs = [];
    if (level && !apart && !beat) {
      const e = Math.abs(dot(D.fwd, V.x)) > 0.5 && D.way > 0.3 ? D.fwd : V.x,
        r0 = Ps[0].B[D.root].p;
      for (let m = -40; m <= 80; m++) {
        const w = add([r0[0], D.floor, r0[2]], mulS(e, m * 0.5)),
          x = cam.project(w)[0],
          u = ref.project(w)[0];
        if (u >= u0 - 0.02 && u <= u1 + 0.02 && x > 0.01 && x < 0.99) xs.push([m * 0.5, x * W]);
      }
      xs.sort((p, q) => p[0] - q[0]);
    }
    return { h: see.h, cen: see.at, cam, whole, xs };
  };
  const beside = level && !apart && keyed && A > 1.45;
  let G = plan(beside),
    row = beside;
  if (beside && G.xs.length > 1) {
    const l = forced ? 12 + em * said.length + (both && q < 1.5 ? 18 + em * 11 : 0) : 0,
      r = S ? W - 8 - 34 * Math.sqrt(q) - em * (S.t.length + 5) : W,
      /* the first number carries the unit and is wider; seen from the left it stands at the right end */
      x0 = G.xs[0][1],
      x1 = G.xs[G.xs.length - 1][1];
    if (Math.min(x0 - em * 2.6, x1 - em) < l || Math.max(x1 + em, x1 < x0 ? x0 + em * 3.6 : 0) > r) {
      row = false;
      G = plan(false);
    }
  }
  const Fs = Fs0(G.whole.h / (o.zoom || 1)),
    { h, cen, cam, xs } = G,
    pt = (p, t) => {
      const q = cam.project(add(p, sh(t)));
      return [q[0] * W, q[1] * H];
    },
    box = [1e9, -1e9],
    order = front(
      D,
      o,
      ts,
      Ps.map((P, i) => add(D.centre(P), sh(ts[i]))),
      ref,
    );
  const tiles = (o.sticks ? [] : Ps)
      .map((P, i) => {
        const w0 = windowOf(D, P, cam, sh(ts[i]), 0.03 + D.body.fat),
          w = inside(flat ? w0 : withShadow(D, P, cam, sh(ts[i]), L, w0)),
          tight = windowOf(D, P, cam, sh(ts[i]), 0.01);
        box[0] = Math.min(box[0], tight[0] * W);
        box[1] = Math.max(box[1], tight[1] * W);
        return {
          i,
          up: order.up[i],
          t: ts[i],
          P,
          cam: camera({ az, el: o.el, at: add(cen, mulS(sh(ts[i]), -1)), h, persp: 0 }, A),
          win: w,
          rect: [w[0] * W, w[2] * H, (w[1] - w[0]) * W, (w[3] - w[2]) * H],
        };
      })
      .filter((T) => T.rect[2] > 0.5 && T.rect[3] > 0.5),
    kF = o.fl / D.maxForce(),
    gy = flat ? cam.project([cen[0], D.floor, cen[2]])[1] * H : 0,
    sign = (f) => (f.s === main || !f.s ? L.force : L.force2),
    /* the time of a pose, centred at x; the first one carries the unit */
    number = (p, x, y, t, unit, took, digits = 2) => {
      const s = (t - a).toFixed(digits),
        l = x - p.width(s, { pt: LT }) / 2;
      let r1 = 2 * x - l;
      if (l < 1 || r1 > W - 1 || took.some(([u, v, w]) => l < v + 2 && r1 > u - 2 && Math.abs(w - y) < 5 * q)) return;
      p.text(x, y, s, { pt: LT, c: L.ink, al: "c" });
      if (unit) {
        const g = p.width(" ", { pt: LT }) || 1;
        p.text(r1 + g, y, "s", { pt: LT, c: L.ink });
        r1 += g + p.width("s", { pt: LT });
      }
      took.push([l, r1, y]);
    },
    /* seen at an angle, the time runs along a line on the floor; a mark leads from it to the number of each pose */
    floorTime = (p) => {
      const g = (t, P) => {
          const r = D.centre(P || D.pose(t, true));
          return [r[0], D.floor, r[2]];
        },
        A = pt(g(a, Ps[0]), a),
        B = pt(g(b, Ps[Ps.length - 1]), b),
        l = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (l < 20 || apart !== true) return;
      const e = [(B[0] - A[0]) / l, (B[1] - A[1]) / l],
        out = 0.09 * W,
        line = [
          [Math.max(4, Math.min(W - 4, A[0] - e[0] * out)), 0],
          [Math.max(4, Math.min(W - 4, B[0] + e[0] * out)), 0],
        ].map(([x]) => [x, A[1] + ((x - A[0]) * e[1]) / (e[0] || 1e-6)]);
      p.line(line, { w: 0.8, c: L.ink });
      const took = [];
      ts.forEach((t, i) => {
        const q0 = pt(g(t, Ps[i]), t),
          q1 = pt(add(g(t, Ps[i]), near), t),
          on = [q0[0], A[1] + ((q0[0] - A[0]) * e[1]) / (e[0] || 1e-6)];
        p.line([on, q1], { w: 0.7, c: L.ink });
        number(p, q1[0], q1[1] + 1.2 + 4.2 * q, t, !i, took);
      });
    };
  return {
    W,
    H,
    bg: L.bg,
    tiles,
    k: "plate",
    ground: !flat,
    glow: o.glow ? L.glow : 0,
    times: ts,
    toPage: (p, i) => pt(p, ts[i]),
    /* where a pose stands in space, for a solid scene */
    order: order.by,
    lab: (p, t) => add(p, sh(t)),
    shifts: ts.map(sh),
    mm: H / h,
    main,
    cam,
    whole: G.whole,
    names: null,
    wants: named ? { n: 8, pt: LT * 0.86, box, gap: 9 } : null,
    /* a plate with many bodies names only the two most active muscles, once, where there is free room */
    tagged:
      !one && o.names && o.muscles && !o.sticks && S && flat && (o.zoom || 1) < 1.01
        ? { n: 2, pt: LT * (q > 1.5 ? 1.03 : 0.8), low: gy }
        : null,
    tags: null,
    act: null,
    tips: [],
    /* what a place on the page says about the force */
    force: forced ? { pt, kF, main } : null,
    /* the arrows and the curve of the force, for the names, which keep away from them */
    wires() {
      const l = this.tips.map(([r]) => r);
      if (forced && !o.sticks)
        for (const t of ts) for (const f of D.forcesAt(t)) l.push([pt(f.P, t), pt(add(f.P, mulS(f.F, kF)), t)]);
      return l;
    },
    /* what a card on the page should not cover: times, scales and names */
    keep() {
      return [
        [0, flat ? gy : H * 0.84, W, H, 4],
        ...(this.names || []).map((s) => [s.r ? s.x - 6 : s.x - 44 * q, s.y - 4 * q, 50 * q, 9 * q, 3]),
        ...(this.tags || []).map((s) => [s.x, s.y, s.w, s.h, 4]),
      ];
    },
    under(p) {
      if (level && apart)
        p.line(
          [
            [W * 0.02, gy],
            [W * 0.98, gy],
          ],
          { w: 0.8, c: L.ink },
        );
      if (beat)
        /* the other leg lies behind everything */
        ts.forEach((t, i) => {
          if (t > (o.upto ?? 1e9) + 1e-9) return;
          const F = D.chrono(t, main || "r").far,
            on = i % 5 === 0;
          if (F)
            p.line(
              F.map((v) => pt(v, t)),
              { w: on ? 0.75 : 0.4, c: L.soft, a: on ? 0.75 : 0.34, cap: "round" },
            );
        });
      if (one) {
        if (flat && moves)
          p.line(
            [
              [W * 0.02, gy],
              [W * 0.98, gy],
            ],
            { w: 0.8, c: L.ink },
          );
      } else this.tips = fan(p, D, o, L, pt, kF, main);
      if (!flat && ruled) floorTime(p);
      if (o.trace && moves && !one) traces(p, D, o, L, pt, main);
    },
    over(p) {
      const near = main,
        shown = (t) => t <= (o.upto ?? 1e9) + 1e-9;
      if (beat) {
        const k = H / h;
        for (const on of [false, true])
          ts.forEach((t, i) => {
            if ((i % 5 === 0) !== on || !shown(t)) return;
            const F = D.chrono(t, main || "r"),
              q = (l) => l.map((v) => pt(v, t));
            if (F.arm && on) p.line(q(F.arm), { w: 0.85, c: L.ink, a: 0.72, cap: "round" });
            if (F.trunk) {
              p.line(q(F.trunk), { w: on ? 1.2 : 0.4, c: L.ink, a: on ? 1 : 0.42, cap: "round" });
              p.dot(...pt(F.trunk[2], t), (on ? 0.019 : 0.0062) * k, { c: L.ink, a: on ? 1 : 0.42 });
            }
            p.line(q(F.near), { w: on ? 1.95 : 0.4, c: L.ink, a: on ? 1 : 0.42, cap: "round" });
          });
        for (const [r, q] of this.tips) p.line(r, { ...q, w: q.w * 1.15 });
      } else if (o.sticks)
        for (const front of [false, true])
          for (const t of ts) {
            if (!shown(t)) break;
            for (const [u, v, side, top] of D.sticks(t)) {
              if ((side !== "" && side !== near) === front) continue;
              const x = pt(u, t),
                y = pt(v, t);
              p.line([x, y], { w: front ? 0.9 : 0.6, c: front ? L.ink : L.soft, cap: "round" });
              if (top) p.dot(...y, (0.016 * H) / h, { c: L.ink });
            }
          }
      if (o.marks)
        for (const t of ts)
          if (shown(t)) for (const m of D.markersAt(t)) p.dot(...pt(m, t), Math.max(0.5, (0.011 * H) / h), { c: L.mark });
      if (this.act) crossing(p, this.tips, this.act);
      /* the force of each pose, in front of the body; thinner where it crosses an active muscle */
      if (forced && !o.sticks)
        for (const t of ts)
          if (shown(t))
            for (const f of D.forcesAt(t).sort((x) => (x.s === main ? 1 : -1)))
              arrow(p, pt(f.P, t), pt(add(f.P, mulS(f.F, kF)), t), {
                w: 1.6,
                c: sign(f),
                head: 9,
                edge: L.bg,
                edgeW: 0.5,
                own: true,
                /* engraved muscles have no colour that the shaft could hide */
                thin: this.act && L.id !== "line" && ((x, y) => this.act(x, y) > 0.5),
                least: 4,
              });
      if (this.names) drawNames(p, this.names, L, S, this.wants.pt);
      if (this.tags) drawTags(p, this.tags, L, this.tagged.pt);
      if (level) {
        if (!apart) {
          if (xs.length > 1) {
            const z = xs[0][0],
              y = gy + 2.2;
            p.line(
              [
                [xs[0][1], y],
                [xs[xs.length - 1][1], y],
              ],
              { w: 0.9, c: L.ink },
            );
            for (const [m, x] of xs) {
              const full = Math.abs(m - z) % 1 < 1e-6;
              p.line(
                [
                  [x, y],
                  [x, y + (full ? 2.8 : 1.6)],
                ],
                { w: 0.9, c: L.ink },
              );
              if (full || xs.length === 2)
                p.text(x, y + 3.4 + 4.2 * q, fmt(m - z) + (m === z ? " m" : ""), { pt: LT, c: L.ink, al: "c" });
            }
          }
        } else {
          /* a short mark every tenth of a second: close together where little moves */
          for (let i = 0; i * st <= b - a + 1e-9; i++) {
            const t = a + i * st,
              r = D.centre(D.pose(t, true)),
              x = pt([r[0], D.floor, r[2]], t)[0];
            if (shown(t) && x > W * 0.02 && x < W * 0.98)
              p.line(
                [
                  [x, gy],
                  [x, gy + 1.5],
                ],
                { w: 0.7, c: L.ink },
              );
          }
        }
      }
      if (flat ? (ruled && apart) || (one && moves && o.ruler) : false) {
        const took = [];
        if (beat) {
          /* a number at every fifth or tenth strong figure, so that they do not crowd */
          const at = (t) => {
              const r = D.centre(D.pose(t, true));
              return pt([r[0], D.floor, r[2]], t)[0];
            },
            wide = Math.abs(at(b) - at(a)) / ((b - a) / st),
            m = [1, 2, 5, 10, 20, 50].find((m) => m * wide > 17 * q) || 50;
          for (let i = 0; a + i * m * st <= b + 1e-9; i++)
            number(p, at(a + i * m * st), gy + 3.6 + 4.2 * q, a + i * m * st, !i, took, st < 0.1 ? 2 : 1);
        } else
          ts.forEach((t, i) => {
            /* the number stands under the centre of mass, which stays over the feet in a squat too */
            const r = D.centre(Ps[i]);
            number(p, pt([r[0], D.floor, r[2]], t)[0], gy + 3.6 + 4.2 * q, t, one || !i, took);
          });
      }
      if (keyed) {
        const y = row ? gy + 5.6 + 4.2 * q : H - 5.2,
          y1 = stacked ? y - 8.5 * q : y;
        if (S) key(p, W - 8, stacked ? y : y1, L, S, LT, scaleW, 3 * q, lacks(D, o, S));
        if (forced) {
          /* the arrow must not cross the ground line */
          const under = flat && gy > 0 && gy < y1 ? y1 - gy - 1.4 : 0,
            F = under > 5 ? Math.min(Fs, down((under * h) / (kF * H))) : Fs,
            l = (F * kF * H) / h,
            up = tiny * PT * 1.28;
          arrow(p, [9, y1 + 0.6], [9, y1 + 0.6 - l], { w: 1.6, c: L.force, head: 9 });
          p.text(12.5, y1 - up, said, { pt: LT, c: L.ink });
          p.text(12.5, y1, tells(fmt(F)), { pt: tiny, c: L.soft });
          if (both && q < 1.5) {
            /* which foot has which colour */
            let x = 12.5 + p.width(said, { pt: LT }) + 5;
            for (const [s, c] of [
              [main, L.force],
              [main === "r" ? "l" : "r", L.force2],
            ]) {
              p.line(
                [
                  [x, y1 - up - 1.4 * q],
                  [x + 5, y1 - up - 1.4 * q],
                ],
                { w: 1.6, c },
              );
              p.text(x + 6.4, y1 - up, word[s], { pt: LT, c: L.ink });
              x += 6.4 + p.width("right", { pt: LT }) + 4;
            }
          }
        }
      }
    },
  };
}

/* The film and the 3D view: one body in motion, and curves that are drawn as it moves. */
import { camera } from "./gl.js";
import { xp, add, mulS, dot } from "./osim.js";
import { at } from "./files.js";
import {
  PT,
  valueAt,
  fold,
  ticks,
  fmt,
  even,
  arrow,
  key,
  pieces,
  drawNames,
  nameBox,
  unit,
  tensOf,
  write,
  swatch,
} from "./marks.js";
import { shades, bandsOf, windowOf, withShadow, inside, through, mainSide, traces, stepOf, loaded, lacks } from "./stage.js";
import { hill, band, ladder, score, whose } from "./figure.js";
import { base, sideOf } from "./names.js";
import { hex } from "./color.js";
const WORD = { r: "right", l: "left" };
/* how wide a film is in the units of its letters: smaller for upright films, so that the letters stay readable on a phone */
export const filmWidth = (A) => (A >= 1.4 ? 320 : A >= 0.9 ? 225 : 180);
/* the middle of the way that the body takes in the shown time, and its even speed along it */
function middle(D) {
  const [a, b] = D.range,
    k = a + "_" + b;
  if (D.mid && D.mid.k === k) return D.mid;
  const N = 16,
    Q = [...Array(N)].map((_, i) => D.pose(a + ((b - a) * i) / (N - 1), true).B[D.root].p),
    s = [0, 0, 0],
    m = [0, 0, 0],
    mt = (N - 1) / 2;
  let sx = 0;
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 3; k++) {
      m[k] += Q[i][k] / N;
      s[k] += Q[i][k] * (i - mt);
    }
    sx += (i - mt) ** 2;
  }
  return (D.mid = { k, m, v: s.map((x) => (x / sx) * (N - 1)) });
}
/* The room that the body needs in the whole shown time, around the point that the camera follows: the middle of the circle on the
   floor that holds it, how wide this circle is, and its lowest and highest point. It is the same from all sides, so nothing is
   ever cut off and the body does not change its size when the view is turned. */
function realm(D, follow, walk) {
  const [a, b] = D.range,
    k = [a, b, !!walk, [...D.body.off].join()].join();
  if (D.realm && D.realm.k === k) return D.realm;
  const n = b > a ? 28 : 1,
    X = [],
    Y = [],
    Z = [];
  let y0 = D.floor,
    y1 = -1e9;
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? a + ((b - a) * i) / (n - 1) : a,
      P = D.pose(t, true),
      g = follow(t);
    for (const x of D.body.box) {
      const name = D.body.names[x.body],
        T = P.B[name];
      if (!T || name === "ground" || D.body.off.has(name)) continue;
      for (const c of x.c) {
        const q = xp(T, c);
        X.push(q[0] - g[0]);
        Z.push(q[2] - g[2]);
        Y.push(q[1]);
        y0 = Math.min(y0, q[1]);
        y1 = Math.max(y1, q[1]);
      }
    }
  }
  if (!X.length)
    return (D.realm = {
      k,
      x: 0,
      z: 0,
      r: D.tall / 2,
      y0,
      y1: y0 + D.tall,
      hull: [
        [D.tall / 4, y0],
        [D.tall / 4, y0 + D.tall],
      ],
    });
  /* the circle: from the middle of the box a few steps towards the farthest point */
  let x = (Math.min(...X) + Math.max(...X)) / 2,
    z = (Math.min(...Z) + Math.max(...Z)) / 2,
    r = 0;
  for (let s = 1; s > 0.002; s *= 0.94) {
    let far = 0,
      j = 0;
    for (let i = 0; i < X.length; i++) {
      const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2;
      if (d > far) {
        far = d;
        j = i;
      }
    }
    r = Math.sqrt(far);
    x += (X[j] - x) * s * 0.12;
    z += (Z[j] - z) * s * 0.12;
  }
  r = 0;
  for (let i = 0; i < X.length; i++) r = Math.max(r, Math.hypot(X[i] - x, Z[i] - z));
  /* the outline of that room, turned around the middle: how high and how low it reaches at every distance from the middle */
  const C = 16,
    top = Array(C).fill(-1e9),
    low = Array(C).fill(1e9);
  for (let i = 0; i < X.length; i++) {
    const c = Math.min(C - 1, Math.floor((Math.hypot(X[i] - x, Z[i] - z) / (r || 1)) * C));
    top[c] = Math.max(top[c], Y[i]);
    low[c] = Math.min(low[c], Y[i]);
  }
  const hull = [[0, D.floor]];
  for (let c = 0; c < C; c++) if (top[c] > -1e8) hull.push([((c + 1) / C) * r, top[c]], [((c + 1) / C) * r, low[c]]);
  return (D.realm = { k, x, z, r, y0, y1, hull });
}
/* The smallest picture that holds this room from every side. under, over: free parts at the lower and upper edge. Returns the height of
   the picture (m, at the middle) and the height of its centre above the floor of the lab. */
function hold(K, el, persp, A, under, over) {
  const s = Math.sin((el * Math.PI) / 180),
    c = Math.cos((el * Math.PI) / 180),
    tan = Math.tan((persp * Math.PI) / 360);
  let h = (K.y1 - K.y0) / (1 - under - over),
    cy = (K.y0 + K.y1) / 2;
  for (let n = 0; n < 12; n++) {
    const d = tan > 0 ? h / 2 / tan : 1e6;
    let u = -1e9,
      v = 1e9,
      w = 0;
    for (const [r, y] of K.hull)
      for (let k = 0; k <= 8; k++) {
        /* the place turns around the middle: towards the eye, sideways, away from it */
        const q = (k * Math.PI) / 8,
          near = r * Math.cos(q),
          f = d / Math.max(0.2 * d, d - (y - cy) * s - near * c),
          up = ((y - cy) * c - near * s) * f;
        u = Math.max(u, up);
        v = Math.min(v, up);
        w = Math.max(w, r * Math.sin(q) * f);
      }
    const tall = (u - v) / (1 - under - over),
      wide = (2.05 * w) / A,
      H = Math.max(tall, wide),
      /* where the picture is higher than needed, most of the free room lies above */
      free = H - tall,
      mid = (u + over * H + (v - under * H)) / 2 + free * 0.1;
    cy += mid / Math.max(0.3, c);
    if (Math.abs(H - h) < 1e-4 && Math.abs(mid) < 1e-4) break;
    h = H;
  }
  return { h, cy };
}
/* a net on the floor, half a metre from line to line, that fades away from the body, and towards the curves. bw: where they begin */
function floor(p, pr, D, c, L, R, bw) {
  const g = 0.5,
    f = D.fwd,
    s = [-f[2], 0, f[0]],
    n = Math.ceil(R / g),
    c0 = [0, 1].map((k) => Math.round(dot(c, k ? s : f) / g) * g),
    o = [dot(c, f), dot(c, s)],
    P = (u, v) => pr([f[0] * u + s[0] * v, D.floor, f[2] * u + s[2] * v]);
  for (const k of [0, 1])
    for (let i = -n; i <= n; i++) {
      const w = c0[k] + i * g,
        M = 24;
      for (let j = 0; j < M; j++) {
        const u0 = o[1 - k] - R + (2 * R * j) / M,
          u1 = u0 + (2 * R) / M,
          r = Math.hypot(w - o[k], (u0 + u1) / 2 - o[1 - k]) / R;
        if (r >= 1) continue;
        const e = k ? [P(u0, w), P(u1, w)] : [P(w, u0), P(w, u1)],
          m = (e[0][0] + e[1][0]) / 2,
          f = bw ? Math.max(0, Math.min(1, (bw - m) / (0.22 * bw))) : 1;
        if (f > 0) p.line(e, { w: 0.55, c: L.soft, a: 0.75 * (1 - r * r) * f * (2 - f) });
      }
    }
}
/* the muscle that a curve belongs to: on the leg that stands out, or on the only one of which the file holds values. -1: none */
export const muscleOf = (D, s, main) => {
  const A = (s.kind === "activation" ? D.act : D.mforce).map,
    M = D.model.muscles,
    l = M.map((x, i) => i).filter((i) => base(M[i].n) === s.b && A[M[i].n]);
  return l.find((i) => (sideOf(M[i].n) || main) === main) ?? l[0] ?? -1;
};
/* is there a colour scale below the body? */
const keyedBelow = (o, S, D, L) =>
  o.legend &&
  o.muscles &&
  D.model.muscles.length > 0 &&
  !S.some((s) => (o.by === "activation" && s.kind === "activation") || (L.id === "line" && s.kind === "score"));
export function film(D, o, L, t) {
  const solid = !!o.solid,
    A = o.ratio,
    W = solid ? (A >= 1 ? 320 : 320 * Math.max(0.6, A)) : filmWidth(A),
    H = W / A,
    z = o.text || 1,
    [a, b] = D.range,
    moving = b > a,
    main = mainSide(D, o),
    S = solid || !moving ? [] : o.sigs,
    tall = A < 1.2,
    M = tall ? 9 : 13,
    cw = S.length ? (tall ? W - 2 * M : W * (0.3 + 0.05 * z)) : 0,
    x0 = tall ? M : W - cw - M,
    bw = S.length && !tall ? W - cw - M * 1.4 : W,
    bh = S.length && tall ? H * (A < 0.8 ? 0.64 - 0.03 * (S.length - 1) : 0.58 - 0.03 * (S.length - 1)) : H,
    P = D.pose(t),
    mid = middle(D),
    u = moving ? (t - a) / (b - a) - 0.5 : 0,
    az = o.az + D.az0 + (o.sway || 0) * Math.sin(2 * Math.PI * (u + 0.5)),
    follow = (t) => {
      const u = o.walk && moving ? (t - a) / (b - a) - 0.5 : 0;
      return [mid.m[0] + mid.v[0] * u, 0, mid.m[2] + mid.v[2] * u];
    },
    flat = Math.abs(o.el) < 4 && !o.persp,
    /* the camera sees the whole movement from every side; near parts look larger in perspective */
    K = realm(D, follow, o.walk),
    under = solid ? 0.1 : keyedBelow(o, S, D, L) ? 0.13 : 0.075,
    over = solid ? 0.03 + (o.head || 0) : 0.05,
    { h, cy } = hold(K, o.el, o.persp || 0, bw / bh, under, over),
    f0 = follow(t),
    go = [f0[0] + K.x, 0, f0[2] + K.z],
    whole = camera({ az, el: o.el, at: [go[0], cy, go[2]], h, persp: o.persp || 0 }, bw / bh),
    see = through(whole, o),
    /* a smaller window keeps the same perspective: the eye stays where it is and the angle gets narrower */
    fov = (o.persp || 0) * (Math.PI / 180),
    persp = fov ? (2 * Math.atan(Math.tan(fov / 2) / (o.zoom || 1)) * 180) / Math.PI : 0,
    cam = camera({ az, el: o.el, at: see.at, h: see.h, persp }, bw / bh),
    win0 = windowOf(D, P, cam, [0, 0, 0], 0.05 + D.body.fat),
    win = inside(flat ? win0 : withShadow(D, P, cam, [0, 0, 0], L, win0)),
    tight = windowOf(D, P, cam, [0, 0, 0], 0.01),
    mm = bh / see.h;
  /* the muscles whose curves are shown have an outline, as white or black as their curve */
  const marks = [];
  if (o.mark !== false && o.muscles && !solid)
    for (const s of S)
      if (s.kind === "activation" || s.kind === "mforce") {
        const m = muscleOf(D, s, main);
        if (m >= 0) marks.push({ m, k: L.ink, c: hex(L.ink) });
      }
  const tiles = [
      { i: 0, t, P, cam, win, marks, rect: [win[0] * bw, win[2] * bh, (win[1] - win[0]) * bw, (win[3] - win[2]) * bh] },
    ].filter((T) => T.rect[2] > 0.5 && T.rect[3] > 0.5),
    pr = (p) => {
      const q = cam.project(p);
      return [q[0] * bw, q[1] * bh];
    },
    kF = o.fl / D.maxForce(),
    Sh = o.muscles && D.model.muscles.length ? shades(D, o) : null,
    Sb = bandsOf(D, o),
    forced = o.lines && D.force,
    /* a curve of an activation wears the scale; a curve of a force does not */
    keyed = o.legend && Sh && !S.some((s) => (o.by === "activation" && s.kind === "activation") || (L.id === "line" && s.kind === "score")),
    /* a curve beside the body is the scale already; the colour of a muscle without a value still has to be named */
    gone = !keyed && !!o.legend && !!Sh && lacks(D, o, Sh),
    named = solid && o.names && o.muscles && !o.moving,
    sign = (f) => (f.s === main || !f.s ? L.force : L.force2),
    big = (tall ? 24 : 27) * z,
    small = 12 * z;
  return {
    W,
    H,
    bg: L.bg,
    tiles,
    k: solid ? "solid" : "film",
    hatch: 1.3,
    ground: !flat,
    glow: o.glow ? L.glow : 0,
    times: [t],
    toPage: (p) => pr(p),
    mm,
    cam,
    whole,
    body: [0, 0, bw, bh],
    main,
    names: null,
    wants: named
      ? {
          n: bw < 260 ? 6 : 8,
          free: bw < 260 ? 0.2 : 0.6,
          pt: 10.5 * z,
          box: [Math.max(bw * 0.2, tight[0] * bw), Math.min(bw * 0.82, tight[1] * bw)],
          gap: bw < 220 ? 5 : 13,
          /* the lower edge of the clock */
          closed: keyed ? [W - M - 118 * z, bh - 11 * z, W, bh] : gone ? [bw - M - 40 * z, bh - 11 * z, bw, bh] : null,
          left: moving && !o.still ? M + H * (o.clear ? 0 : o.head || 0) + big * PT : 0,
        }
      : null,
    force: forced ? { pt: (p) => pr(p), kF, main } : null,
    /* the arrows of the force, for the names, which keep away from them */
    wires: () => (forced ? D.forcesAt(t).map((f) => [pr(f.P), pr(add(f.P, mulS(f.F, kF)))]) : []),
    /* what a card on the page should not cover: the clock, the scale, the names, the curves */
    keep() {
      return [
        [M, M + H * (o.head || 0) - 2, 44 * z, 14 * z, 5],
        ...(keyed
          ? [[(S.length && !tall ? bw : W) - M - 112 * z, (S.length && tall ? bh : H) - 11 * z, 112 * z, 11 * z, 6]]
          : []),
        ...(S.length ? [[x0, tall ? bh : 0, cw, tall ? H - bh : H, 3]] : []),
        ...(this.names || []).map((s) => [s.r ? s.x - 6 : s.x - 44 * z, s.y - 4 * z, 50 * z, 9 * z, 3]),
      ];
    },
    under(p) {
      p.clip(0, 0, bw, bh, () => {
        if (flat) {
          const y = pr([go[0], D.floor, go[2]])[1];
          p.line(
            [
              [0, y],
              [bw, y],
            ],
            { w: 1.1, c: L.ink },
          );
          if (o.ruler && D.way > 0.3)
            for (let m = -60; m <= 120; m++) {
              const q = pr(add([mid.m[0] - mid.v[0] / 2, D.floor, mid.m[2] - mid.v[2] / 2], mulS(D.fwd, m * 0.5)));
              if (q[0] < -9 || q[0] > bw + 9) continue;
              p.line(
                [
                  [q[0], y],
                  [q[0], y + (m % 2 ? 1.6 : 2.8)],
                ],
                { w: 1.1, c: L.ink },
              );
              if (m % 2 === 0) p.text(q[0], y + 3.6 + 4.2 * z, fmt(m / 2) + " m", { pt: small, c: L.ink, al: "c" });
            }
        } else if (o.ruler && o.el > -2)
          floor(p, pr, D, [P.centre[0], 0, P.centre[2]], L, Math.max(1.5, D.tall * 0.95), S.length && !tall ? bw : 0);
        /* in a film: where the force was just before; older lines fade away */
        if (forced && moving && !solid) {
          const back = 0.3,
            dt = Math.max(0.01, stepOf(b - a) / 2);
          for (let s = t - dt; s > Math.max(a, t - back); s -= dt)
            for (const f of D.forcesAt(s))
              p.line([pr(f.P), pr(add(f.P, mulS(f.F, kF)))], { w: 0.7, c: sign(f), a: 0.75 * (1 - (t - s) / back) });
        }
        if (o.trace && moving) traces(p, D, o, L, (q) => pr(q), main, { from: Math.max(a, t - 0.5), to: t, fade: true, w: 1 });
      });
    },
    /* what stays at full strength when the body is dimmed: names, clock, scale */
    words(p) {
      if (this.names) drawNames(p, this.names, L, Sh, this.wants.pt);
      if (moving && !o.still) {
        /* the clock starts with the shown part, like the numbers under the poses of a plate */
        const s = (t - a).toFixed(2),
          y = M + H * (o.clear ? 0 : o.head || 0) + big * PT * 0.72;
        p.text(M, y, s + " s", { pt: big, b: true, c: L.ink });
        if (o.slow > 1 && !solid) p.text(M, y + small * PT * 1.45, "1/" + o.slow + " of real speed", { pt: small, c: L.soft });
      }
      if (keyed && solid && (o.zoom || 1) > 1.15 && !p.solid)
        p.rect(W - M - 118 * z, bh - 11 * z, 124 * z, 11 * z, { c: L.bg, a: 0.78 });
      if (keyed || gone) this.scale(p);
    },
    /* the colour scale; the answer is its left edge */
    scale(p) {
      if (gone) return swatch(p, S.length && !tall ? bw - 2 : W - M, (S.length && tall ? bh : H) - M * 0.55, L, small, 3 * z);
      return key(
        p,
        S.length && !tall ? bw - 2 : W - M,
        (S.length && tall ? bh : H) - M * 0.55,
        L,
        Sh,
        small,
        40 * Math.sqrt(z) * (W < 260 ? 0.7 : 1),
        3 * z,
        lacks(D, o, Sh),
      );
    },
    over(p) {
      p.clip(0, 0, bw, bh, () => {
        if (o.marks) for (const m of D.markersAt(t)) p.dot(...pr(m), Math.max(0.8, 0.011 * mm), { c: L.mark });
        if (forced) {
          const F = D.forcesAt(t)
            .sort((x) => (x.s === main ? 1 : -1))
            .map((f) => ({ f, u: pr(f.P), v: pr(add(f.P, mulS(f.F, kF))), n: Math.round(Math.hypot(...f.F)) }));
          for (const { f, u, v } of F) arrow(p, u, v, { w: 2.6, c: sign(f), head: 13, edge: L.bg, edgeW: 0.7, own: true });
          /* The value stands under its own foot. Where it would lie on the other foot or on the colour scale, it stands beside its own
             one, on the free side. If the foot is outside the picture, it stands at the tip of the arrow. */
          const says = F.filter((x) => x.n >= 50),
            hl = small * PT * 0.74,
            low0 = (S.length && tall ? bh : H) - M * 0.55,
            ruler = { text() {}, rect() {}, line() {}, width: (s, o) => p.width(s, o) },
            took = keyed || gone ? [[this.scale(ruler) - 2, low0 - hl - 1.6, W, low0 + 2]] : [],
            lap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3],
            /* the names of the muscles: a number of the force must not run into the value of a muscle */
            said = this.names ? this.names.map((s) => nameBox(p, s, Sh, this.wants.pt)) : [],
            feet = says.map(({ f, u }) => {
              const B = [u[0], u[1], u[0], u[1]];
              for (const x of D.body.box) {
                const n = D.body.names[x.body];
                if (!/calcn|toes|foot|hand|(^|_)(pes|hoof|paw)(_|$)/i.test(n) || !P.B[n] || (f.s && sideOf(n) !== f.s)) continue;
                const l = x.c.map((q) => pr(xp(P.B[n], q)));
                /* only the part that carries the force */
                if (Math.min(...l.map((q) => Math.hypot(q[0] - u[0], q[1] - u[1]))) > 0.3 * mm) continue;
                for (const q of l) {
                  B[0] = Math.min(B[0], q[0]);
                  B[1] = Math.min(B[1], q[1]);
                  B[2] = Math.max(B[2], q[0]);
                  B[3] = Math.max(B[3], q[1]);
                }
              }
              return B;
            });
          /* for the tests: where the numbers stand, and the names they had to keep away from */
          this.nums = { said, at: [] };
          if (!(p.solid && o.still))
            says.forEach((q, i) => {
              const s = q.n + " N",
                w = p.width(s, { pt: small, b: true }),
                own = feet[i],
                rest = [...feet.filter((_, j) => j !== i), ...took, ...said],
                put = (x, y) => [x, y - hl, x + w, y + 0.6],
                low = put(q.u[0] - w / 2, Math.max(q.u[1] + 6.4 * z, own[3] + hl + 1.2)),
                /* away from the other foot */
                mid = rest.length ? (rest[0][0] + rest[0][2]) / 2 : 0,
                y = (own[1] + own[3]) / 2 + hl / 2,
                right = put(own[2] + 1.6, y),
                left = put(own[0] - 1.6 - w, y),
                sides = (own[0] + own[2]) / 2 >= mid ? [right, left] : [left, right],
                fits = (b) => b[0] > 2 && b[2] < bw - 1 && b[3] < bh - 1 && !rest.some((r) => lap(b, r));
              /* beside the foot, under or over a name that stands there */
              const moved = () => {
                for (const b of [low, ...sides])
                  for (const n of said)
                    if (lap(b, n))
                      for (const y of [n[3] + hl + 0.8, n[1] - 0.8]) {
                        const c = put(b[0], y);
                        if (fits(c)) return c;
                      }
              };
              /* where none of these is free: beside the arrow, a third of the way up or at its tip; and if every place is taken,
                 the one that covers least */
              const up = [q.u[0] + (q.v[0] - q.u[0]) / 3, q.u[1] + (q.v[1] - q.u[1]) / 3],
                beside = [
                  put(up[0] + 2.4, up[1]),
                  put(up[0] - 2.4 - w, up[1]),
                  put(q.v[0] + 2.4, q.v[1] + hl),
                  put(q.v[0] - 2.4 - w, q.v[1] + hl),
                ],
                covers = (b) =>
                  (b[0] > 2 && b[2] < bw - 1 && b[1] > 1 && b[3] < bh - 1 ? 0 : 1e6) +
                  rest.reduce(
                    (n, r) =>
                      n +
                      Math.max(0, Math.min(b[2], r[2]) - Math.max(b[0], r[0])) *
                        Math.max(0, Math.min(b[3], r[3]) - Math.max(b[1], r[1])),
                    0,
                  ),
                least = () => [low, ...sides, ...beside].reduce((a, b) => (covers(b) < covers(a) ? b : a));
              const at =
                q.u[0] > 4 && q.u[0] < bw - 4 && q.u[1] < bh - 2
                  ? [low, ...sides].find(fits) || moved() || beside.find(fits) || least()
                  : put(q.v[0] + 3, Math.max(H * (o.head || 0) + 5, q.v[1] + 1.4));
              took.push(at);
              this.nums.at.push(at);
              p.text(at[0], at[3] - 0.6, s, { pt: small, c: sign(q.f), b: true, halo: L.bg });
            });
        }
      });
      this.words(p);
      if (!S.length) return;
      const pt = 13 * z,
        n = S.length,
        axis = 9 + 4 * z,
        Y0 = tall ? bh + 4 : M - 2,
        Hh = (H - Y0 - axis - (tall ? 3 : M * 0.5)) / n,
        head = pt * PT * 1.05 + 3,
        ph0 = Hh - head - 4,
        ax = x0 + 5 + 9 * z,
        aw = cw - 5 - 9 * z,
        X = (v) => ax + (aw * (v - a)) / (b - a),
        K = 200,
        x = (i) => X(a + ((b - a) * i) / K),
        fj = (K * (t - a)) / (b - a),
        j = Math.max(0, Math.min(K, Math.round(fj))),
        T = (i) => a + ((b - a) * i) / K,
        done = (y) => y.map((v, i) => (i <= j ? v : NaN)),
        rest = (y) => y.map((v, i) => (i >= j ? v : NaN));
      S.forEach((s, i) => {
        /* the words for right and left stand beside the title, or below it where the title is long */
        if (s.kind === "score") this.rows = this.rows || score(D, o, main, tall ? 5 : Math.max(4, Math.floor(ph0 / (6.6 * z))));
        const act = s.kind === "activation",
          tenth = s.kind === "score" || act ? 0 : tensOf(D, s),
          u = unit(s.u, tenth),
          title =
            s.kind === "score"
              ? Sb
                ? Sb.t + (whose(this.rows) ? ", " + whose(this.rows) : "")
                : ""
              : s.t + (u ? " (" + u + ")" : ""),
          bold = (t) => p.width(t, { pt, b: true }),
          /* a long title goes on two lines */
          lines = fold(title, bold, aw),
          lead = pt * PT * 1.25,
          shown = Object.keys(s.sides || {}).filter(
            (k) => s.kind !== "force" || Object.keys(s.sides).length < 2 || loaded(D).includes(s.sides[k].side),
          ),
          words = p.width("right", { pt: small }) + p.width("left", { pt: small }) + 26,
          low = s.kind !== "score" && shown.length === 2 && bold(lines[lines.length - 1]) + words > aw ? small * PT * 1.35 : 0,
          down = (lines.length - 1) * lead + low,
          y = Y0 + i * Hh + head + down,
          ph = ph0 - down;
        lines.forEach((l, k) => write(p, ax, y - 3 - low - (lines.length - 1 - k) * lead, l, { pt, b: true, c: L.ink }));
        if (s.kind === "score") {
          const l = this.rows;
          l.forEach((r, q) => {
            const R = ph / l.length,
              v = [...Array(K + 1)].map((_, i) => valueAt(Sb.A.T, r.c, T(i)) / Sb.max),
              y1 = y + q * R;
            pieces(rest(v), x, () => y1 + R * (L.id === "line" ? 0.72 : 0.96)).forEach((g) => p.line(g, { w: 0.6, c: L.soft, a: 0.5 }));
            band(p, done(v), x, y1 + R * 0.72, R * (L.id === "line" ? 0.26 : 0.24), L);
            p.text(ax, y1 + R * 0.36, r.name, { pt: Math.min(small * 0.84, (R * 0.4) / PT), c: L.ink });
          });
        } else {
          const C = {};
          let lo = Infinity,
            hi = -Infinity;
          for (const sd in s.sides) {
            if (s.kind === "force" && Object.keys(s.sides).length > 1 && !loaded(D).includes(s.sides[sd].side)) continue;
            C[sd] = [...Array(K + 1)].map((_, i) => {
              const v = D.val(s, sd, T(i));
              if (isFinite(v)) {
                lo = Math.min(lo, v);
                hi = Math.max(hi, v);
              }
              return v;
            });
          }
          if (act) {
            lo = 0;
            hi = 1;
          } else {
            if (!isFinite(lo)) {
              lo = 0;
              hi = 1;
            }
            if (/force/.test(s.kind)) lo = Math.min(0, lo);
            if (hi - lo < 1e-9) {
              hi += 1;
              lo -= 1;
            }
            const m = (hi - lo) * 0.05;
            if (lo !== 0) lo -= m;
            hi += m;
          }
          const Y = (v) => y + ph - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * ph,
            ks = Object.keys(C),
            first = C[main] ? main : ks[0],
            oth = ks.filter((k) => k !== first),
            c1 = s.kind === "force" ? L.force : L.ink,
            c2 = s.kind === "force" ? L.force2 : L.soft,
            run = (y, q) => pieces(y, x, Y).forEach((g) => p.line(g, q)),
            hue = act && o.by === "activation" && o.muscles;
          if (oth.length === 1 && WORD[first]) {
            let xr = ax + aw;
            for (const [w, c] of [
              [WORD[oth[0]] || oth[0].replace(/^p/, "plate "), c2],
              [WORD[first], c1],
            ]) {
              p.text(xr, y - 3, w, { pt: small, al: "r", c: L.ink });
              xr -= p.width(w, { pt: small }) + 1.6;
              p.line(
                [
                  [xr - 7, y - 4.3],
                  [xr, y - 4.3],
                ],
                { w: 1.8, c },
              );
              xr -= 11;
            }
          }
          /* as many numbers at the axis as have room above each other */
          const near = (T) => T.length > 1 && Math.abs(Y(T[1]) - Y(T[0])) < small * PT * 1.1;
          let T1 = act ? [0, 0.5, 1] : ticks(lo, hi, 3);
          for (let n = 2; n > 0 && near(T1); n--) T1 = act ? [0, 1] : ticks(lo, hi, n);
          if (near(T1)) T1 = T1.slice(0, 1);
          const m = 10 ** tenth,
            num = even(T1.map((v) => v / m));
          for (const v of T1)
            p.text(ax - (hue ? 4.6 : 2.4), Y(v) + small * PT * 0.35, num(v / m), { pt: small * 0.92, al: "r", c: L.ink });
          if (hue) ladder(p, ax - 3.2, 2.2, y, ph, L);
          p.line(
            [
              [ax, Y(Math.max(lo, Math.min(hi, 0)))],
              [ax + aw, Y(Math.max(lo, Math.min(hi, 0)))],
            ],
            { w: 0.8, c: L.soft },
          );
          if (hue) hill(p, done(C[first]), x, Y, L);
          for (const k of oth) {
            run(rest(C[k]), { w: 1.3, c: c2, dash: [0.1, 3], cap: "round" });
            run(done(C[k]), { w: 1.6, c: c2 });
          }
          const E = D.emg,
            ec = E && o.emg !== false && act && E.map[s.b];
          if (ec && (D.emgSide || "r") === first) {
            const e = [...Array(K + 1)].map((_, i) => {
              const u = T(i);
              return u < E.T.t[0] || u > E.T.t[E.T.n - 1] ? NaN : at(E.T, ec, u) / E.max[ec];
            });
            run(e, { w: 1.2, c: L.soft, dash: [5, 4] });
          }
          run(rest(C[first]), { w: 1.7, c: c1, dash: [0.1, 3.6], cap: "round" });
          run(done(C[first]), { w: 2.8, c: c1, cap: "round" });
          const v = D.val(s, first, t);
          if (isFinite(v)) {
            p.dot(X(t), Y(v), 2.5, { c: L.bg });
            p.dot(X(t), Y(v), 1.7, { c: c1 });
          }
        }
        /* one line through all curves: now */
        p.line(
          [
            [X(t), y],
            [X(t), y + ph],
          ],
          { w: 0.7, c: L.ink, a: 0.55 },
        );
      });
      const yb = Y0 + n * Hh - 2.2;
      p.line(
        [
          [ax, yb],
          [ax + aw, yb],
        ],
        { w: 0.8, c: L.ink },
      );
      const T2 = ticks(0, b - a, tall ? 4 : 5),
        num2 = even(T2);
      for (const v of T2) {
        const q = X(a + v);
        p.line(
          [
            [q, yb],
            [q, yb + 1.6],
          ],
          { w: 0.8, c: L.ink },
        );
        p.text(q, yb + 2.4 + small * PT * 0.8, num2(v) + (v === 0 ? " s" : ""), { pt: small * 0.92, al: "c", c: L.ink });
      }
    },
  };
}

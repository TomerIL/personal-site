/* The figure: every pose exactly above the moment it belongs to, and the curves below. */
import { camera } from "./gl.js";
import { add, mulS, xp } from "./osim.js";
import { at } from "./files.js";
import { base, sideOf, muscleName } from "./names.js";
import { called } from "./parts.js";
import { PT, nice, valueAt, fold, ticks, fmt, even, arrow, key, pieces, unit, tensOf, endOf, write } from "./marks.js";
import { wideOf } from "./paint.js";
import { FULL } from "./looks.js";
import {
  shades,
  bandsOf,
  windowOf,
  withShadow,
  moments,
  eventful,
  events,
  lands,
  loaded,
  mainSide,
  front,
  lacks,
} from "./stage.js";
const WORD = { r: "right", l: "left" };
/* from the trunk down to the foot, front before back: the order in which the bands are read */
const DOWN = [
  /rect_?abd|obl|ercspn|lumbar/i,
  /psoas|iliacus/i,
  /^gl(ut_?)?_?max/i,
  /^gl(ut_?)?_?med/i,
  /^gl(ut_?)?_?min/i,
  /piri|peri$|gem|quad_?fem/i,
  /^tfl/i,
  /^sar/i,
  /^pect|^add|^gra/i,
  /rec_?t?_?fem|^rf$/i,
  /vas/i,
  /^bi?_?f|bifem|ham|semi/i,
  /gas/i,
  /soleus/i,
  /tib_?ant|edl|ext_?dig|ehl|ext_?hal|per_?tert/i,
  /tib_?post|fdl|fhl|flex_|per_?/i,
];
const height = (n) => {
  const i = DOWN.findIndex((r) => r.test(n));
  return i < 0 ? 99 : i;
};
/* a muscle of the leg has at least one point of its path on the leg */
const onLeg = (m) => m.pts.some((p) => /femur|thigh|patella|tibia|shank|talus|calcn|foot|toe/i.test(p.body));
/* the muscles of one leg for the score: those that are most active, from the hip down to the foot. If the file holds only the other side,
   that one. The list also says whose muscles these are: the side, and whether all of them belong to a leg */
export function score(D, o, side, n) {
  const S = bandsOf(D, o),
    A = S && S.A,
    [a, b] = D.range,
    K = 80,
    only = o.only && o.only.length ? new Set(o.only) : null;
  if (!A) return [];
  const of = (sd) => {
    const L = [];
    for (const m of D.model.muscles) {
      const c = A.map[m.n];
      if (!c || (sd && sideOf(m.n) && sideOf(m.n) !== sd)) continue;
      let sum = 0,
        k = 0,
        top = -1,
        t0 = 0;
      for (let i = 0; i <= K; i++) {
        const v = valueAt(A.T, c, a + ((b - a) * i) / K) / S.max;
        if (!isFinite(v)) continue;
        sum += v;
        k++;
        if (v > top + 1e-4) {
          top = v;
          t0 = i / K;
        }
      }
      if (k) L.push({ m: m.n, leg: onLeg(m), c, name: muscleName(base(m.n)), mean: sum / k, top, t0 });
    }
    return L.filter((x) => (only ? only.has(base(x.m)) : x.top > 0.12))
      .sort((p, q) => q.mean - p.mean)
      .slice(0, only ? 40 : n)
      .sort((p, q) => height(base(p.m)) - height(base(q.m)) || (base(p.m) < base(q.m) ? -1 : 1));
  };
  let l = of(side);
  if (!l.length && side) l = of(side === "r" ? "l" : "r");
  const sides = [...new Set(l.map((x) => sideOf(x.m)).filter(Boolean))];
  l.side = sides.length === 1 ? sides[0] : "";
  l.legs = l.length > 0 && l.every((x) => x.leg);
  return l;
}
/* "right leg", or "right side" where not all of the muscles belong to a leg, or nothing */
export const whose = (l) => (l && l.side ? WORD[l.side] + (l.legs ? " leg" : " side") : "");
/* the area under a curve in one light colour, because its height is the value already; the scale of the body stands beside the axis */
export function hill(p, y, X, Y, L) {
  if (L.id === "line") {
    /* engraved: lines that get stronger with the height, so that the share of ink is the value on the axis */
    const d = 0.95,
      n = Math.floor((Y(0) - Y(1)) / d);
    for (let k = 0; k < n; k++) {
      const yy = Y(0) - (k + 0.5) * d,
        v = (FULL * (Y(0) - yy)) / (Y(0) - Y(1));
      for (const g of pieces(y, X, Y)) {
        let on = null;
        for (let i = 0; i < g.length; i++) {
          const under = g[i][1] <= yy;
          if (under && on === null)
            on = i ? g[i - 1][0] + ((g[i][0] - g[i - 1][0]) * (yy - g[i - 1][1])) / (g[i][1] - g[i - 1][1] || -1e-9) : g[i][0];
          if (on !== null && (!under || i === g.length - 1)) {
            const e = under
              ? g[i][0]
              : g[i - 1][0] + ((g[i][0] - g[i - 1][0]) * (yy - g[i - 1][1])) / (g[i][1] - g[i - 1][1] || 1e-9);
            if (e > on) p.rect(on, yy - (d * v) / 2, e - on, d * v, { c: L.ink });
            on = null;
          }
        }
      }
    }
    return;
  }
  for (const g of pieces(y, X, Y)) p.poly([[g[0][0], Y(0)], ...g, [g[g.length - 1][0], Y(0)]], { c: L.fill });
}
/* the scale as a bar beside an axis */
export function ladder(p, x, w, y, h, L) {
  if (L.id === "line") {
    const n = Math.floor(h / 0.95);
    for (let k = 0; k < n; k++) {
      const v = (FULL * ((k + 0.5) * 0.95)) / h;
      p.rect(x, y + h - (k + 0.5) * 0.95 - (0.95 * v) / 2, w, 0.95 * v, { c: L.ink });
    }
    return;
  }
  for (let i = 0; i < 40; i++) p.rect(x, y + (h * i) / 40, w, h * (1 - i / 40), { c: L.sc.css(1 - (i + 0.5) / 40) });
}
/* a stretch without a value: the colour of clay, as on the body, with a fine edge where clay is close to the paper */
export function gapMark(p, a, b, y0, hh, L, bare) {
  p.rect(a, y0 - hh, b - a, 2 * hh, { c: L.clay });
  if (L.id !== "black" && !bare)
    p.line(
      [
        [a, y0 - hh],
        [b, y0 - hh],
        [b, y0 + hh],
        [a, y0 + hh],
        [a, y0 - hh],
      ],
      { w: 0.35, c: L.id === "line" ? L.ink : L.soft },
    );
}
/* a muscle as a small curve on a line of its own: as high as its activation, filled with one colour. The colours of the scale belong to
   the body. y0: the middle of its place, r: half the height of a value of 1. In the engraved look a band that swells to both sides */
export function band(p, y, X, y0, r, L) {
  const h = (s) => Math.max(0.09, s * r);
  /* where the file holds no value, the band is not left empty: an empty place would read as a value of 0 */
  for (let i = 0; i < y.length; i++) {
    if (isFinite(y[i])) continue;
    let j = i;
    while (j + 1 < y.length && !isFinite(y[j + 1])) j++;
    const a = X(Math.max(0, i - 1)),
      b = X(Math.min(y.length - 1, j + 1));
    /* thin, because in a band thickness is the value */
    if (b > a) gapMark(p, a, b, L.id === "line" ? y0 : y0 + r, 0.3, L, true);
    i = j;
  }
  if (L.id === "line") {
    /* engraved like the muscles: the share of ink is the activation */
    const K = y.length - 1,
      a = X(0),
      b = X(K),
      n = Math.max(1, Math.round((b - a) / 0.95)),
      d = (b - a) / n;
    p.line(
      [
        [a, y0],
        [b, y0],
      ],
      { w: 0.35, c: L.ink },
    );
    for (let k = 0; k < n; k++) {
      const i = ((k + 0.5) / n) * K,
        j = Math.min(K - 1, Math.floor(i)),
        v = y[j] + (i - j) * (y[j + 1] - y[j]);
      if (v > 0.02) p.rect(a + (k + 0.5) * d - (d * FULL * v) / 2, y0 - h(v), d * FULL * v, 2 * h(v), { c: L.ink });
    }
    return;
  }
  const low = y0 + r,
    Y = (v) => low - 2 * r * Math.max(0, Math.min(1, v));
  hill(p, y, X, Y, L);
  p.line(
    [
      [X(0), low],
      [X(y.length - 1), low],
    ],
    { w: 0.35, c: L.faint },
  );
  for (const g of pieces(y, X, Y)) p.line(g, { w: 0.7, c: L.ink });
}
/* what the short line over a band means */
const limit = (D) => (D.over() ? "at 1 or more" : "at 1, the limit of the model");
/* stretches at full activation: from index to index */
function full(y) {
  const g = [];
  y.forEach((v, i) => {
    if (!(v > 0.995)) return;
    /* a dip shorter than one percent of the width is no gap */
    if (g.length && i - g[g.length - 1][1] <= Math.max(1, y.length * 0.01)) g[g.length - 1][1] = i;
    else g.push([i, i]);
  });
  return g.filter((u) => u[1] - u[0] > y.length * 0.006);
}
export function figure(D, o, L) {
  const W = o.width,
    narrow = W < 120,
    pt = narrow ? 8 : 7.5,
    /* on a wide page the names of the bands stand in the margin, level with their bands */
    aside = !narrow,
    s1 = pt * PT,
    [a, b] = D.range,
    main = mainSide(D, o),
    other = main === "r" ? "l" : "r",
    S = b > a ? o.sigs : [],
    moving = b > a,
    X = (t) => (moving ? ml + (pw * (t - a)) / (b - a) : ml + pw / 2),
    az = o.az + D.az0,
    ref = camera({ az, el: o.el, at: [0, 0, 0], h: 1, persp: 0 }, 1),
    tallest = o.tallest || (narrow ? 44 : 68),
    lists = S.map((s) => (s.kind === "score" ? score(D, o, main, narrow ? 7 : 10) : null)),
    con = moving && o.contact !== false && lands(D),
    feet = [main, other, ""].filter((s) => D.steps.on.some((c) => c.s === s)),
    ground = (s) => (WORD[s] ? cap(WORD[s]) + " foot" : "Foot") + " on the ground",
    margin = aside
      ? Math.max(
          14,
          ...lists.flatMap((l) => (l || []).map((r) => wideOf(r.name, { pt: pt - 0.5 }) + 4)),
          ...(con ? feet.map((s) => wideOf(ground(s), { pt: pt - 0.5 }) + 4) : []),
        )
      : 12,
    edge = narrow ? 2 : 5;
  let ml = margin,
    mr = narrow ? 3.5 : 5,
    pw = W - ml - mr,
    ev = null,
    ts,
    Ps,
    bx,
    cs,
    mm = 1,
    v0,
    v1;
  /* poses at events: as many as fit beside each other at the full size */
  const measure = () => {
      Ps = ts.map((t) => D.pose(t));
      bx = Ps.map((P) => windowOf(D, P, ref, [0, 0, 0], 0.015));
      cs = Ps.map((P) => ref.project(D.centre(P))[0]);
      v0 = Math.min(...bx.map((w) => w[2]));
      v1 = Math.max(...bx.map((w) => w[3]));
    },
    n = moving ? o.poses : 1,
    pack = o.pack || 0.8;
  if (n > 1 && o.pace === "event") {
    ts = [a, (a + b) / 2, b];
    measure();
    let size = tallest / (v1 - v0);
    /* how far a body reaches to both sides of its own moment */
    const known = new Map(),
      reach = (t) => {
        if (!known.has(t)) {
          const P = D.pose(t),
            w = windowOf(D, P, ref, [0, 0, 0], 0.015),
            c = ref.project(D.centre(P))[0];
          known.set(t, [c - w[0], w[1] - c]);
        }
        return known.get(t);
      },
      fits = (t, u) => X(u) - X(t) >= (reach(t)[1] + reach(u)[0]) * size * pack;
    for (let q = 0; q < 14; q++) {
      ev = eventful(D, n, 0, fits);
      if (ev.length >= Math.min(n, 5) || q === 13) break;
      size *= 0.94;
    }
    ts = ev.map((e) => e.t);
  } else ts = n > 1 ? moments(D, o, n) : [a];
  measure();
  const N = ts.length,
    size = () => {
      let m = tallest / (v1 - v0);
      /* neighbours may touch a little, never cover each other */
      for (let i = 1; i < N; i++) {
        const need = bx[i - 1][1] - cs[i - 1] + cs[i] - bx[i][0];
        m = Math.min(m, (X(ts[i]) - X(ts[i - 1])) / (need * pack));
      }
      return Math.max(m, (tallest / (v1 - v0)) * 0.3);
    };
  mm = size();
  for (let i = 0; i < 6; i++) {
    ml = Math.max(margin, (cs[0] - bx[0][0]) * mm + edge);
    mr = Math.max(narrow ? 3.5 : 6, (bx[N - 1][1] - cs[N - 1]) * mm + edge);
    pw = W - ml - mr;
    mm = size();
  }
  const top = 2.5,
    flat = Math.abs(o.el) < 4,
    yg = top + (v1 - v0) * mm,
    up = front(
      D,
      o,
      ts,
      Ps.map((P) => D.centre(P)),
      ref,
      true,
    ).up,
    tiles = Ps.map((P, i) => {
      const c = cs[i],
        w0 = windowOf(D, P, ref, [0, 0, 0], 0.03 + D.body.fat),
        w = flat ? w0 : withShadow(D, P, ref, [0, 0, 0], L, w0),
        V = ref.V,
        uc = (w[0] + w[1]) / 2 - 0.5,
        vc = (w[2] + w[3]) / 2 - 0.5,
        cw = w[1] - w[0],
        ch = w[3] - w[2],
        cam = camera({ az, el: o.el, at: [0, 1, 2].map((k) => V.x[k] * uc - V.y[k] * vc), h: ch, persp: 0 }, cw / ch);
      return {
        i,
        up: up[i],
        t: ts[i],
        P,
        cam,
        win: [0, 1, 0, 1],
        rect: [X(ts[i]) + (w[0] - c) * mm, top + (w[2] - v0) * mm, cw * mm, ch * mm],
      };
    }),
    toPage = (p, i) => {
      const q = ref.project(p);
      return [X(ts[i]) + (q[0] - cs[i]) * mm, top + (q[1] - v0) * mm];
    },
    gy = flat ? top + (ref.project([0, D.floor, 0])[1] - v0) * mm : yg,
    kF = o.fl / D.maxForce(),
    sides = feet,
    told = ev && ev.some((e) => e.k),
    yT = gy + 1 + s1 * 1.25,
    /* What happens at a pose, in up to three lines. The most telling words get their place first; where two would touch, the later ones
       are set narrower, or left out. */
    says = (() => {
      const E = ev || [],
        out = E.map(() => null),
        put = [],
        wide = (s) => wideOf(s, { pt: pt - 0.5 });
      for (const i of E.map((_, i) => i)
        .filter((i) => E[i].k)
        .sort((p, q) => (E[q].w || 9) - (E[p].w || 9) || p - q))
        for (const l of splits(E[i].k, wide, 17)) {
          const w = Math.max(...l.map(wide)),
            c = Math.max(0.5 + w / 2, Math.min(W - w / 2 - 0.5, X(E[i].t)));
          if (put.some(([u, v]) => c - w / 2 < v + 1.2 && c + w / 2 > u - 1.2)) continue;
          put.push([c - w / 2, c + w / 2]);
          out[i] = { l, c };
          break;
        }
      return out;
    })(),
    yC = yT + (told ? s1 * 1.25 * Math.max(...says.map((s) => (s ? s.l.length : 0))) + 0.4 : 0) + 2,
    rowH = moving ? yC + 0.6 : gy + 4,
    /* the bars of the foot contact: slim where their names stand in the margin, higher where the names stand in them */
    bar = aside ? s1 * 0.62 : s1 * 1.28,
    step = aside ? s1 * 1.45 : bar + 0.9,
    cH = moving && con ? sides.length * step : 0,
    ph = o.high || (narrow ? 20 : 23),
    pg = s1 * 2 + 3.2,
    row = narrow ? 6.9 : 4.7,
    y0 = yC + cH + s1 + 4.2,
    Sh = o.muscles && D.model.muscles.length ? shades(D, o) : null,
    emg = (s) => o.emg !== false && D.emg && s.kind === "activation" && D.emg.map[s.b],
    eS = D.emgSide || "r",
    PN = [],
    K = Math.round(pw * 4),
    /* a muscle along the page, as a share of the most that there can be */
    run = (c, Sx) => [...Array(K + 1)].map((_, i) => valueAt(Sx.A.T, c, a + ((b - a) * i) / K) / Sx.max),
    /* on a narrow page the headings begin at its edge, so that the keys have room beside them */
    xt = narrow ? 1.2 : ml,
    /* The heading of a part and its keys. What does not fit into one line goes on the next one: first the key of the line "at 1", then the
       other keys, then the end of the heading. l: the lines of the heading; key, held: the lines on which the keys stand; n: how many;
       air: free room below them */
    heading = (s, rows) => {
      const Sx = rows && bandsOf(D, o),
        u = rows ? "" : unit(s.u, tensOf(D, s)),
        room = ml + pw - xt,
        bold = (t) => wideOf(t, { pt, b: true }),
        thin = (t) => wideOf(t, { pt: pt - 0.5 }),
        l = fold(
          rows
            ? Sx.t + (whose(rows) ? ", " + whose(rows) : "")
            : s.kind === "activation"
              ? s.t + " in the model"
              : s.t + (u ? " (" + u + ")" : ""),
          bold,
          room,
        ),
        last = bold(l[l.length - 1]);
      let key = l.length - 1,
        held = key,
        wide = 0,
        air = 0;
      const none = !!rows && !!o.legend && (rows.some((r) => run(r.c, Sx).some((v) => !isFinite(v))) || lacks(D, o, Sx));
      if (rows && o.legend) {
        wide = (narrow ? 14 : 24) + 2 + thin(endOf(Sx)) + thin("0");
        if (last + 4 + wide > room) key++;
        /* beside the key: what a line above a band means, and the colour of a muscle or a stretch of time without a value */
        const from = key < l.length ? last + 4 : 0,
          top = !Sx.force && rows.some((r) => full(run(r.c, Sx)).length),
          more = (top ? 5 + thin(limit(D)) + 7 : 0) + (none ? 5 + thin("no value") + 4.6 : 0);
        held = more && from + wide + more > room ? key + 1 : key;
      } else if (!rows) {
        const sides = Object.keys(s.sides).filter(
            (k) => s.kind !== "force" || Object.keys(s.sides).length < 2 || loaded(D).includes(s.sides[k].side),
          ),
          l1 = (sides.length === 2 ? sides.map(sayer) : []).concat(emg(s) ? [emgWord()] : []);
        wide = l1.reduce((q, t) => q + thin(t) + 9.2, 0);
        if (wide && last + 1 + wide > room) key++;
        held = key;
        if (s.kind === "activation") {
          /* if there is no free place beside the lines at 1, what they mean stands under the heading */
          const col = D.act.map[s.sides[sides.includes(main) ? main : sides[0]]],
            big = full(run(col, { A: D.act, max: 1 })).sort((u, v) => v[1] - v[0] - u[1] + u[0]);
          if (big.length && beside(big) === undefined) held = key + 1;
          /* where they stand beside the lines, they have a line of their own below the heading */
          else if (big.length) air = s1 * 0.62 + 0.5;
        }
      }
      return { l, key, held, air, none, n: Math.max(l.length, key + 1, held + 1) };
    },
    /* a place for the words beside one of the lines at 1, where no other of these lines is */
    beside = (big) => {
      const x = (i) => ml + (pw * i) / K,
        w = wideOf(limit(D), { pt: pt - 1 });
      return [...big.map(([, j]) => x(j) + 1.2), ...big.map(([i]) => x(i) - 1.2 - w)].find(
        (l) => l >= ml && l + w <= ml + pw && big.every(([i, j]) => x(j) < l - 0.6 || x(i) > l + w + 0.6),
      );
    },
    sayer = (k) => WORD[k] || k.replace(/^p/, "plate "),
    emgWord = () => (WORD[eS] ? WORD[eS] + ", " : "") + "EMG" + (narrow ? "" : " (highest value = 1)");
  let y = y0;
  for (const [i, s] of S.entries()) {
    const rows = lists[i],
      h = rows ? rows.length * row : ph;
    if (rows && !rows.length) continue;
    const head = heading(s, rows),
      more = (head.n - 1) * s1 * 1.35 + head.air;
    y += more;
    PN.push({ s, y, h, rows, head });
    y += h + pg;
  }
  const yEnd = PN.length ? y - pg : yC + cH,
    keyed =
      o.legend &&
      Sh &&
      !PN.some((q) => (o.by === "activation" && q.s.kind === "activation") || (L.id === "line" && q.rows && Sh.max === bandsOf(D, o).max)),
    H = moving
      ? yEnd + (PN.length ? 0 : 1) + s1 * (narrow && o.axis === "percent" ? 4.6 : 3.3) + 1.6 + (keyed ? 6 : 0)
      : gy + (keyed ? 10 : 4);
  PN.forEach((q) => {
    let lo = Infinity,
      hi = -Infinity;
    q.K = K;
    q.c = {};
    if (q.rows) {
      const Sx = bandsOf(D, o);
      for (const r of q.rows) r.y = run(r.c, Sx);
      return;
    }
    for (const sd in q.s.sides) {
      /* a foot that carries nothing in this part gets no line at zero */
      if (q.s.kind === "force" && Object.keys(q.s.sides).length > 1 && !loaded(D).includes(q.s.sides[sd].side)) continue;
      const y = [];
      for (let i = 0; i <= K; i++) {
        const v = D.val(q.s, sd, a + ((b - a) * i) / K);
        y.push(v);
        if (isFinite(v)) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      }
      q.c[sd] = y;
    }
    if (emg(q.s)) {
      const E = D.emg,
        c = E.map[q.s.b];
      q.e = [];
      for (let i = 0; i <= K; i++) {
        const t = a + ((b - a) * i) / K;
        q.e.push(t < E.T.t[0] || t > E.T.t[E.T.n - 1] ? NaN : at(E.T, c, t) / E.max[c]);
      }
    }
    if (q.s.kind === "activation") {
      lo = 0;
      hi = 1;
    } else {
      if (!isFinite(lo)) {
        lo = 0;
        hi = 1;
      }
      if (/force/.test(q.s.kind)) lo = Math.min(0, lo);
      if (hi - lo < 1e-9) {
        hi += 1;
        lo -= 1;
      }
      const m = (hi - lo) * 0.06;
      if (lo !== 0) lo -= m;
      hi += m;
    }
    q.lo = lo;
    q.hi = hi;
  });
  const sign = (f) => (f.s === main || !f.s ? L.force : L.force2);
  return {
    W,
    H,
    bg: L.bg,
    tiles,
    k: "figure",
    hatch: narrow ? 0.5 : 0.62,
    ground: !flat,
    glow: o.glow ? L.glow : 0,
    times: ts,
    toPage,
    mm,
    /* the row of poses as a scene in space: how far every pose is moved, and the camera that sees the whole page */
    shifts: ts.map((t, i) => mulS(ref.V.x, (X(t) - W / 2) / mm - (cs[i] - 0.5))),
    rowH,
    cam: camera({ az, el: o.el, at: mulS(ref.V.y, -((rowH / 2 - top) / mm + v0 - 0.5)), h: rowH / mm, persp: 0 }, W / rowH),
    main,
    panels: PN.map((q) => ({
      s: q.s,
      r: [ml, q.y, pw, q.h],
      sides: q.rows ? null : Object.keys(q.c),
      rows:
        q.rows &&
        Object.assign(
          q.rows.map((r) => ({ name: r.name, y: r.y })),
          { side: q.rows.side, legs: q.rows.legs },
        ),
      Y: q.rows ? null : (v) => q.y + ph - ((Math.max(q.lo, Math.min(q.hi, v)) - q.lo) / (q.hi - q.lo)) * ph,
    })),
    X,
    span: [ml, pw, gy, yEnd],
    force: o.lines && D.force ? { pt: (p, t) => toPage(p, ts.indexOf(t)), kF, main } : null,
    /* what a card on the page should not cover: the curves, and their names a little less */
    keep: () => [
      [ml - 8, gy, pw + 10, yEnd - gy + 12, 6],
      [0, yC, ml, H - yC, 1.5],
    ],
    under(p) {
      if (flat)
        p.line(
          [
            [1, gy],
            [W - 1, gy],
          ],
          { w: 0.6, c: L.ink },
        );
    },
    over(p) {
      const sm = pt - 0.5;
      if (!moving) {
        if (keyed) key(p, W - 6, gy + 7, L, Sh, sm, 24, 1.8, lacks(D, o, Sh));
        return;
      }
      /* from every pose down to its moment on the curves */
      const lead = (t, u, v) =>
        p.line(
          [
            [X(t), u],
            [X(t), v],
          ],
          { w: 0.4, c: L.faint },
        );
      for (const t of ts) {
        if (cH) lead(t, yC - 0.8, yC + cH);
        for (const q of PN) lead(t, q.y, q.y + q.h);
      }
      if (o.lines && D.force)
        ts.forEach((t, i) => {
          for (const f of D.forcesAt(t).sort((x) => (x.s === main ? 1 : -1)))
            arrow(p, toPage(f.P, i), toPage(add(f.P, mulS(f.F, kF)), i), {
              w: narrow ? 1 : 1.3,
              c: sign(f),
              head: narrow ? 4.6 : 6,
              edge: L.bg,
              edgeW: 0.5,
              own: true,
            });
        });
      if (o.marks)
        ts.forEach((t, i) => {
          for (const m of D.markersAt(t)) p.dot(...toPage(m, i), Math.max(0.3, 0.011 * mm), { c: L.mark });
        });
      /* when, and what happens there */
      let last = -1e9;
      ts.forEach((t, i) => {
        /* in the unit of the axis below */
        const say = o.axis === "percent" ? ((100 * (t - a)) / (b - a)).toFixed(0) : (t - a).toFixed(2),
          s = say + (i ? "" : o.axis === "percent" ? " %" : " s"),
          x = X(t),
          w = p.width(s, { pt: sm });
        const l = Math.max(0.5, Math.min(W - w - 0.5, x - (i ? w : p.width(say, { pt: sm })) / 2));
        if (l < last + 1) return;
        p.text(l, yT, s, { pt: sm, c: L.ink });
        last = l + w;
      });
      if (told)
        for (const s of says)
          if (s) s.l.forEach((t, j) => p.text(s.c, yT + s1 * 1.25 * (j + 1), t, { pt: sm, al: "c", c: L.soft }));
      if (con)
        sides.forEach((s, i) => {
          const y = yC + i * step + (step - bar) / 2,
            /* the bars are read from the force, so they have its colours */
            c = s === main || !s ? L.force : L.force2,
            say = ground(s);
          let said = aside;
          if (aside) p.text(ml - 2, y + bar * 0.5 + sm * PT * 0.35, say, { pt: sm, al: "r", c: L.ink });
          const free = [];
          for (const k of D.steps.on)
            if (k.s === s) {
              const x0 = Math.max(ml, X(Math.max(a, k.a))),
                x1 = Math.min(ml + pw, X(Math.min(b, k.b)));
              if (x1 > x0) {
                p.rect(x0, y, x1 - x0, bar, { c });
                free.push([x0, x1]);
              }
            }
          const w = p.width(say, { pt: sm - 0.5 });
          for (const [x0, x1] of free)
            if (!said && x1 - x0 > w + 3) {
              p.text(x0 + 1.4, y + bar * 0.5 + sm * PT * 0.33, say, { pt: sm - 0.5, c: L.bg, b: true });
              said = true;
            }
          if (!said && free.length) {
            /* the bar is too short for the words: they stand in the first gap that is wide enough */
            const gaps = free.map((f, k) => [f[1], free[k + 1] ? free[k + 1][0] : W]);
            if (free[0][0] - ml > w + 3) gaps.push([free[0][0] - w - 2.8, free[0][0]]);
            const g = gaps.find((g) => g[1] - g[0] > w + 2.8) || gaps[0];
            p.text(Math.min(g[0] + 1.4, W - w - 0.5), y + bar * 0.5 + sm * PT * 0.33, say, { pt: sm - 0.5, c: L.ink, b: true });
          }
        });
      for (const q of PN) {
        const s = q.s,
          /* the line of the heading with this number */
          yl = (k) => q.y - (q.head.n - 1 - k) * s1 * 1.35 - s1 * 0.75 - q.head.air,
          yN = yl(q.head.key),
          x = (i) => ml + (pw * i) / q.K;
        q.head.l.forEach((t, k) => write(p, xt, yl(k), t, { pt, b: true, c: L.ink }));
        if (q.rows) {
          const Sx = bandsOf(D, o);
          const thick = aside ? row * 0.4 : row * 0.21;
          let held = false;
          q.rows.forEach((r, i) => {
            const y = q.y + i * row,
              c = aside ? y + row * 0.5 : y + row * 0.68;
            band(p, r.y, x, c, thick, L);
            if (aside) p.text(ml - 2, c + sm * PT * 0.35, r.name, { pt: sm, al: "r", c: L.ink });
            else p.text(ml, y + sm * PT * 0.95, r.name, { pt: sm, c: L.ink });
            /* where the model could not give more */
            if (!Sx.force)
              for (const [u, v] of full(r.y)) {
                held = true;
                const z = aside ? c - thick - 0.45 : c + thick + 0.5;
                p.line(
                  [
                    [x(u), z],
                    [x(v), z],
                  ],
                  { w: 0.8, c: L.ink },
                );
              }
          });
          if (o.legend) {
            /* the key is a band itself: low is little, high is much */
            const w = narrow ? 14 : 24,
              one = endOf(Sx),
              x1 = ml + pw - p.width(one, { pt: sm }) - 1,
              mid = yN - sm * PT * 0.35,
              n = 41;
            p.text(ml + pw, yN, one, { pt: sm, al: "r", c: L.ink });
            band(
              p,
              Array.from({ length: n }, (_, i) => i / (n - 1)),
              (i) => x1 - w + (w * i) / (n - 1),
              mid,
              aside ? thick : 1.25,
              L,
            );
            const x0 = x1 - w - 1;
            p.text(x0, yN, "0", { pt: sm, al: "r", c: L.ink });
            const below = q.head.held > q.head.key,
              yk = yl(q.head.held);
            let xr = below ? ml + pw : x0 - p.width("0", { pt: sm }) - 5;
            if (q.head.none) {
              /* the colour of clay, as on the body: no value */
              const sw = 3,
                hh = 1.25,
                sx = xr - p.width("no value", { pt: sm }) - 1.2 - sw;
              p.text(xr, yk, "no value", { pt: sm, al: "r", c: L.ink });
              gapMark(p, sx, sx + sw, yk - sm * PT * 0.35, hh, L);
              xr = sx - 5;
            }
            if (held) {
              const say = limit(D),
                wide = p.width(say, { pt: sm }),
                l = xr - wide,
                y = yk;
              p.line(
                [
                  [l - (narrow ? 4.4 : 6), y - sm * PT * 0.35],
                  [l - 1.2, y - sm * PT * 0.35],
                ],
                { w: 0.8, c: L.ink },
              );
              p.text(l, y, say, { pt: sm, c: L.ink });
            }
          }
          continue;
        }
        const Y = (v) => q.y + ph - ((Math.max(q.lo, Math.min(q.hi, v)) - q.lo) / (q.hi - q.lo)) * ph,
          act = s.kind === "activation",
          forced = s.kind === "force",
          c1 = forced ? L.force : L.ink,
          c2 = forced ? L.force2 : L.soft,
          ks = Object.keys(q.c),
          first = q.c[main] ? main : ks[0],
          oth = ks.filter((k) => k !== first),
          hue = act && o.by === "activation" && o.muscles && !(o.only && o.only.length && !o.only.includes(s.b));
        const T = act ? [0, 0.5, 1] : ticks(q.lo, q.hi, narrow ? 2 : 3),
          m = 10 ** (act ? 0 : tensOf(D, s)),
          num = even(T.map((v) => v / m));
        for (const v of T) {
          p.line(
            [
              [ml - (hue ? 2 : 1.1), Y(v)],
              [ml, Y(v)],
            ],
            { w: 0.5, c: L.ink },
          );
          p.text(ml - (hue ? 2.7 : 1.8), Y(v) + pt * PT * 0.35, num(v / m), { pt: sm, al: "r", c: L.ink });
        }
        if (q.lo < 0 && q.hi > 0 && !act)
          p.line(
            [
              [ml, Y(0)],
              [ml + pw, Y(0)],
            ],
            { w: 0.35, c: L.soft, dash: [2, 2] },
          );
        const run = (y, o) => pieces(y, x, Y).forEach((g) => p.line(g, o));
        if (hue) hill(p, q.c[first], x, Y, L);
        for (const k of oth) run(q.c[k], { w: 1, c: c2 });
        if (q.e) run(q.e, { w: 0.9, c: eS === first ? L.ink : L.soft, dash: [2.4, 1.6] });
        run(q.c[first], { w: 1.4, c: c1 });
        /* where the model could not give more */
        if (act) {
          const big = full(q.c[first]).sort((u, v) => v[1] - v[0] - u[1] + u[0]);
          for (const [i, j] of big)
            p.line(
              [
                [x(i), Y(1) - 0.9],
                [x(j), Y(1) - 0.9],
              ],
              { w: 1.1, c: L.ink },
            );
          if (big.length) {
            const say = limit(D),
              l = beside(big);
            if (l !== undefined) p.text(l, Y(1) - 0.2, say, { pt: sm - 0.5, c: L.ink });
            else {
              const y = yl(q.head.held),
                l1 = ml + pw - p.width(say, { pt: sm });
              p.line(
                [
                  [l1 - (narrow ? 4.4 : 6), y - sm * PT * 0.35],
                  [l1 - 1.2, y - sm * PT * 0.35],
                ],
                { w: 1.1, c: L.ink },
              );
              p.text(l1, y, say, { pt: sm, c: L.ink });
            }
          }
          if (hue) ladder(p, ml - 1.9, 1.5, q.y, ph, L);
        }
        p.line(
          [
            [ml, q.y],
            [ml, q.y + ph],
          ],
          { w: 0.5, c: L.ink },
        );
        /* which line is which */
        let xr = ml + pw;
        const lab = (t, c, w, dash) => {
          p.text(xr, yN, t, { pt: sm, al: "r", c: L.ink });
          xr -= p.width(t, { pt: sm }) + 1.1;
          p.line(
            [
              [xr - 5.5, yN - 0.8],
              [xr, yN - 0.8],
            ],
            { w, c, dash },
          );
          xr -= 5.5 + 2.6;
        };
        if (q.e) lab(emgWord(), eS === first ? L.ink : L.soft, 0.9, [2.4, 1.6]);
        if (oth.length) {
          if (oth.length === 1) lab(sayer(oth[0]), c2, 1);
          lab(sayer(first), c1, 1.4);
        }
      }
      const pc = o.axis === "percent",
        yb = PN.length ? yEnd : yC + cH + 1,
        T = pc ? [0, 20, 40, 60, 80, 100] : ticks(0, b - a, narrow ? 4 : 8);
      p.line(
        [
          [ml, yb],
          [ml + pw, yb],
        ],
        { w: 0.5, c: L.ink },
      );
      const num = even(T);
      for (const v of T) {
        const xx = pc ? ml + (pw * v) / 100 : X(a + v);
        p.line(
          [
            [xx, yb],
            [xx, yb + 1.1],
          ],
          { w: 0.5, c: L.ink },
        );
        p.text(xx, yb + 1.6 + s1, num(v), { pt: sm, al: "c", c: L.ink });
      }
      const long = pc ? "100 % = " + (b - a).toFixed(2) + " s" : "",
        name = pc ? called(D.now).axis : "Time (s)",
        two = narrow && pc && p.width(name + "; " + long, { pt }) > W - 3;
      p.text(ml + pw / 2, yb + 2.4 + s1 * 2.4, pc && !two ? name + "; " + long : name, { pt, al: "c", c: L.ink });
      if (two) p.text(ml + pw / 2, yb + 2.4 + s1 * 3.7, long, { pt: sm, al: "c", c: L.soft });
      if (keyed) key(p, ml + pw, H - 1.6, L, Sh, sm, 24, 1.8, lacks(D, o, Sh));
      if (o.lines && D.force) {
        const Fs = nice(D.maxForce() / 2),
          l = Fs * kF * mm,
          xx = 2.6,
          yy = top + l + 2;
        arrow(p, [xx, yy], [xx, yy - l], { w: narrow ? 1 : 1.3, c: L.force, head: narrow ? 4.6 : 6 });
        /* words beside the arrow, if the first pose leaves them room at this height */
        const words = ["Ground reaction", "force"],
          size = "Arrow: " + fmt(Fs) + " N";
        let free = W;
        for (const x of D.body.box) {
          const B = Ps[0].B[D.body.names[x.body]];
          if (!B || D.body.off.has(D.body.names[x.body])) continue;
          const q = x.c.map((c) => ref.project(xp(B, c))),
            ys = q.map((e) => top + (e[1] - v0) * mm);
          if (Math.min(...ys) < yy + 1.5) free = Math.min(free, ...q.map((e) => ml + (e[0] - cs[0]) * mm));
        }
        if (free - 1.5 > xx + 2.2 + Math.max(...words.map((t) => p.width(t, { pt: sm })))) {
          p.text(xx + 2.2, yy - s1 * 2.6, words[0], { pt: sm, c: L.ink });
          p.text(xx + 2.2, yy - s1 * 1.3, words[1], { pt: sm, c: L.ink });
          p.text(xx + 2.2, yy, size, { pt: sm, c: L.soft });
          /* upright beside the arrow, and never beyond the edge of the page */
        } else p.text(xx + 3.4, Math.max(yy, p.width(size, { pt: sm }) + 1), size, { pt: sm, c: L.ink, rot: -90 });
      }
    },
  };
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
/* the ways to set some words: in one line if they are short, else in two or three lines of about the same length */
function splits(s, width, max) {
  const w = s.split(" "),
    out = width(s) <= max || w.length < 2 ? [[s]] : [];
  for (const n of [2, 3]) {
    if (w.length < n) break;
    let best = null;
    const go = (from, left, l) => {
      if (left === 1) {
        const q = [...l, w.slice(from).join(" ")],
          c = Math.max(...q.map(width));
        if (!best || c < best.c - 0.01) best = { c, q };
        return;
      }
      for (let i = from + 1; i <= w.length - left + 1; i++) go(i, left - 1, [...l, w.slice(from, i).join(" ")]);
    };
    go(0, n, []);
    out.push(best.q);
  }
  return out;
}
export { events };

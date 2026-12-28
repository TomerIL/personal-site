/* Small things that every layout draws: numbers, arrows, colour scales, curves, and the names beside a body. */
import { at } from "./files.js";
import { base, sideOf, muscleName } from "./names.js";
import { FULL } from "./looks.js";
export const PT = 25.4 / 72;
/* a heading that is wider than its room goes on two lines, if possible at a comma: the name, and what the numbers are */
export const fold = (text, wide, room) => {
  if (wide(text) <= room) return [text];
  for (const cut of [", ", " "]) {
    const w = text.split(cut);
    for (let i = w.length - 1; i > 0; i--) {
      const l = [w.slice(0, i).join(cut) + cut.trim(), w.slice(i).join(cut)];
      if (l.every((x) => wide(x) <= room)) return l;
    }
  }
  /* one very long word, such as a file name */
  let n = text.length;
  while (n > 4 && wide(text.slice(0, n) + "\u2026") > room) n--;
  return [text.slice(0, n) + "\u2026"];
};
/* a muscle force in words; small ones, as in the hand, with one or two decimals. max: the end of the scale */
export const newton = (v, max) => (max >= 20 ? fmt(Math.round(v)) : v.toFixed(max >= 2 ? 1 : 2)) + " N";
/* the value of a column at a moment, or NaN where the table says nothing: more than one frame before its first or after its last moment, or in
   an empty cell. (at() holds the first and the last value.) */
export const valueAt = (T, c, t) => {
  const d = T.n > 1 ? (1.01 * (T.t[T.n - 1] - T.t[0])) / (T.n - 1) + 1e-6 : 1e-6;
  return t < T.t[0] - d || t > T.t[T.n - 1] + d ? NaN : at(T, c, t);
};
const WORD = { r: "right", l: "left" };
export const nice = (x) => {
  const e = Math.pow(10, Math.floor(Math.log10(x))),
    m = x / e;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e;
};
/* the round number at which a scale can end: never below x */
export const above = (x) => {
  if (!(x > 0)) return 1;
  const e = Math.pow(10, Math.floor(Math.log10(x) + 1e-9));
  return e * [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((m) => m * e >= x * (1 - 1e-6));
};
export function ticks(a, b, n) {
  if (!(b > a)) return [a];
  const s = nice((b - a) / n),
    o = [];
  for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-6; v += s) o.push(Math.abs(v) < s * 1e-6 ? 0 : v);
  return o;
}
export const fmt = (v) => {
  const a = Math.abs(v);
  if (a >= 1e5)
    return (
      (v < 0 ? "\u2212" : "") +
      Math.round(a)
        .toFixed(0)
        .replace(/\B(?=(\d{3})+$)/g, ",")
    );
  const s = a >= 100 || Number.isInteger(+v.toFixed(6)) ? v.toFixed(0) : a >= 1 ? v.toFixed(1) : v.toFixed(2).replace(/0$/, "");
  return s.replace("-", "\u2212");
};
/* all numbers of one axis with the same number of decimals */
export function even(T) {
  let d = 0;
  while (d < 4 && T.some((v) => Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) > 1e-6)) d++;
  return (v) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d).replace("-", "\u2212");
}
/* From 100,000 on, an axis or a scale counts in a power of ten that stands with the unit: 12 (10⁹ N). No result of a movement is as
   large, but a file can hold such numbers. */
const UP = "⁰¹²³⁴⁵⁶⁷⁸⁹",
  seen = new WeakMap();
export const tens = (m) => (m >= 1e5 && m < Infinity ? 3 * Math.floor(Math.log10(m) / 3 + 1e-9) : 0),
  unit = (u, k) => (k ? "10" + [...String(k)].map((d) => UP[d]).join("") + (u ? " " + u : "") : u);
/* the power for one curve, between the two ends that are shown */
export function tensOf(D, s) {
  const [a, b] = D.range,
    h = seen.get(s);
  if (h && h.a === a && h.b === b) return h.k;
  let m = 0;
  for (const sd in s.sides)
    for (let i = 0; i <= 200; i++) {
      const v = Math.abs(D.val(s, sd, a + ((b - a) * i) / 200));
      if (v > m && v < Infinity) m = v;
    }
  seen.set(s, { a, b, k: tens(m) });
  return tens(m);
}
/* the number at the end of a scale */
export const endOf = (S) => fmt(S.max / 10 ** (S.k || 0));
/* The fonts of the pictures hold no small raised digits. So those of 10⁹ are drawn as normal ones, smaller and higher up. */
const bits = (s) => {
  const m = /^(.*10)([⁰¹²³⁴-⁹]+)(.*)$/.exec(s);
  return m && [m[1], [...m[2]].map((c) => UP.indexOf(c)).join(""), m[3]];
};
export const widthOf = (p, s, o) => {
  const b = bits(s);
  return b
    ? b.reduce((w, t, i) => w + (t ? p.width(t, i === 1 ? { ...o, pt: o.pt * 0.68 } : o) : 0), o.pt * PT * 0.06)
    : p.width(s, o);
};
export function write(p, x, y, s, o) {
  const b = bits(s);
  if (!b) return p.text(x, y, s, o);
  let at = x - widthOf(p, s, o) * (o.al === "r" ? 1 : o.al === "c" ? 0.5 : 0);
  b.forEach((t, i) => {
    if (!t) return;
    const q = { ...o, al: "l", pt: o.pt * (i === 1 ? 0.68 : 1) };
    p.text(at, y - (i === 1 ? o.pt * PT * 0.33 : 0), t, q);
    at += p.width(t, q) + (i ? 0 : o.pt * PT * 0.06);
  });
}
/* a line with a thin edge in the colour of the page, so that it can be read on light and on dark ground */
export function edged(p, pts, o) {
  if (o.edge) p.line(pts, { ...o, w: o.w + 2 * (o.edgeW ?? 0.7), c: o.edge, a: 1, keep: true });
  p.line(pts, o);
}
export function arrow(p, a, b, o) {
  /* in a solid scene the forces are arrows in space */
  if (p.solid && o.own) return;
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = Math.hypot(dx, dy),
    h = Math.min(o.head * PT, l * 0.65);
  if (l < (o.least || o.head * PT * 0.4)) return;
  const ux = dx / l,
    uy = dy / l,
    w = h * 0.34,
    end = [b[0] - ux * h * 0.8, b[1] - uy * h * 0.8],
    tip = [b, [b[0] - ux * h - uy * w, b[1] - uy * h + ux * w], [b[0] - ux * h + uy * w, b[1] - uy * h - ux * w]];
  /* pieces of the shaft: thinner and without an edge where o.thin says so */
  const cut = [];
  if (o.thin) {
    const n = Math.max(2, Math.ceil(l / 0.6)),
      at = (i) => [a[0] + ((end[0] - a[0]) * i) / n, a[1] + ((end[1] - a[1]) * i) / n];
    for (let i = 0; i < n; i++) {
      const [x, y] = at(i + 0.5),
        f = !!o.thin(x, y),
        c = cut[cut.length - 1];
      if (c && c.f === f) c.b = at(i + 1);
      else cut.push({ f, a: at(i), b: at(i + 1) });
    }
    /* no beads: a short thick piece between two thin ones stays thin */
    for (let i = 1; i < cut.length - 1; i++) {
      const c = cut[i];
      if (!c.f && Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]) < 6) {
        cut[i - 1].b = cut[i + 1].b;
        cut.splice(i, 2);
        i--;
      }
    }
  } else cut.push({ f: false, a, b: end });
  if (o.edge) {
    const e = (o.edgeW ?? 0.7) * PT,
      H = h + 2.6 * e,
      W = w + 1.5 * e,
      B = [b[0] + ux * 1.9 * e, b[1] + uy * 1.9 * e];
    for (const c of cut) if (!c.f) p.line([c.a, c.b], { w: o.w + 2 * (o.edgeW ?? 0.7), c: o.edge });
    p.poly([B, [B[0] - ux * H - uy * W, B[1] - uy * H + ux * W], [B[0] - ux * H + uy * W, B[1] - uy * H - ux * W]], {
      c: o.edge,
    });
  }
  for (const c of cut) p.line([c.a, c.b], { w: c.f ? o.w * 0.55 : o.w, c: o.c, a: o.a });
  p.poly(tip, { c: o.c, a: o.a });
}
/* the colour scale. The words end at x; returns where they begin */
/* the colour that stands for no value, with its words, ending at x; returns where the next thing to its left may end */
export function swatch(p, x, y, L, pt, h) {
  const t = "no value",
    g0 = pt * PT * 0.5,
    sw = Math.max(h * 1.5, 2.2),
    sx = x - p.width(t, { pt }) - g0 * 0.8 - sw;
  p.text(x, y, t, { pt, al: "r", c: L.ink });
  p.rect(sx, y - h, sw, h, { c: L.clay });
  if (L.id !== "black")
    p.line(
      [
        [sx, y - h],
        [sx + sw, y - h],
        [sx + sw, y],
        [sx, y],
        [sx, y - h],
      ],
      { w: 0.35, c: L.id === "line" ? L.ink : L.soft },
    );
  return sx - g0 * 2.4;
}
export function key(p, x, y, L, S, pt, most, h, none) {
  /* where some muscles have no value, the colour that stands for it is shown beside the scale */
  if (none) x = swatch(p, x, y, L, pt, h);
  const n = 64,
    one = !S.force,
    g = pt * PT * 0.5,
    marks = one ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1],
    m1 = p.width(endOf(S), { pt }),
    /* shorter where the words need the room */
    w = Math.max(8, Math.min(most, x - 0.8 - m1 - 3.6 * g - p.width("0", { pt }) - widthOf(p, S.t, { pt }))),
    X = x - m1 - g - w;
  p.text(x, y, endOf(S), { pt, al: "r", c: L.ink });
  if (L.id === "line") {
    const c = Math.round(w / 1.15),
      d = w / c;
    for (let i = 0; i < c; i++) {
      const v = FULL * ((i + 0.5) / c);
      p.rect(X + d * (i + 0.5 - v / 2), y - h, d * v, h, { c: L.ink });
    }
  } else for (let i = 0; i < n; i++) p.rect(X + (w * i) / n, y - h, w * (1 - i / n), h, { c: L.sc.css((i + 0.5) / n) });
  if (L.id !== "black")
    p.line(
      [
        [X, y - h],
        [X + w, y - h],
        [X + w, y],
        [X, y],
        [X, y - h],
      ],
      { w: 0.35, c: L.id === "line" ? L.ink : L.soft },
    );
  for (const m of marks.slice(1, -1))
    p.line(
      [
        [X + w * m, y + 0.5],
        [X + w * m, y + 1.6],
      ],
      { w: 0.6, c: L.ink },
    );
  p.text(X - g, y, "0", { pt, al: "r", c: L.ink });
  const z = X - g * 2.6 - p.width("0", { pt });
  write(p, z, y, S.t, { pt, al: "r", c: L.ink });
  return z - widthOf(p, S.t, { pt });
}
/* pieces of a curve without gaps in the data */
export function pieces(y, X, Y) {
  const out = [];
  let g = [];
  y.forEach((v, i) => {
    if (isFinite(v)) g.push([X(i), Y(v)]);
    else {
      if (g.length > 1) out.push(g);
      g = [];
    }
  });
  if (g.length > 1) out.push(g);
  return out;
}
/* names of the most active muscles beside one body; thin lines lead to the place where each muscle is seen best.
   who: which muscle is seen at which spot of the page (from Press.who) */
/* closed: a part of the picture where no name may end, because a scale lies over it: [x0, y0, x1, y1] */
const BAR = 13,
  /* as wide as a muscle force gets */
  WIDE = "0000 N";
/* the size of the dot that marks a muscle: no name for a muscle of which less can be seen. A strip of a very active muscle gets a smaller
   dot instead, down to this share */
const DOT = 1.05,
  SMALL = 0.45;
const valuesOf = (D, o) => (!D.motion ? null : o.by === "force" ? D.mforce : o.by === "activation" ? D.act : null);
/* how far every spot is from the edge of the muscle that is seen there, in thirds of a pixel; true to a few per cent in every direction */
function depth(id, w, h) {
  const d = new Uint16Array(w * h),
    go = (i, a, b, c, e) => {
      const m = id[i],
        f = (j, q) => (id[j] === m ? d[j] + q : q - 1);
      return Math.min(f(a, 3), f(b, 4), f(c, 3), f(e, 4));
    };
  for (let y = 1; y < h - 1; y++)
    for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) if (id[i]) d[i] = go(i, i - 1, i - w - 1, i - w, i - w + 1);
  for (let y = h - 2; y > 0; y--)
    for (let x = w - 2, i = y * w + w - 2; x > 0; x--, i--)
      if (id[i]) d[i] = Math.min(d[i], go(i, i + 1, i + w + 1, i + w, i + w - 1));
  return d;
}
export function callouts(
  who,
  D,
  o,
  L,
  lay,
  box,
  { n = 12, pt = 11, gap = 6, width, margin = 5, free = false, left = 0, closed = null } = {},
) {
  const { w, h } = who,
    k = w / lay.W,
    /* a name leads to the flesh of a muscle, not to its tendon */
    id = who.id.map((m, i) => (who.flesh[i] ? m : 0));
  if (closed)
    for (let y = Math.max(0, Math.floor(closed[1] * k)); y < Math.min(h, closed[3] * k); y++)
      id.fill(0, y * w + Math.max(0, Math.floor(closed[0] * k)), y * w + Math.min(w, Math.ceil(closed[2] * k)));
  const dist = depth(id, w, h),
    /* the numbers that colour the muscles; with one colour the names stand alone */
    A = valuesOf(D, o),
    t = lay.times[0],
    /* the name, and below it the value, its bar and the side */
    broad = (s) =>
      Math.max(
        width(s.name, { pt }),
        width(o.by === "force" ? WIDE : "0.00", { pt: pt - 1, b: true }) +
          3.6 +
          BAR +
          (WORD[s.sd] ? width(WORD[s.sd], { pt: pt - 1 }) : 0),
      );
  const S = new Map();
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      const m = id[i];
      if (!m) continue;
      let s = S.get(m);
      if (!s) S.set(m, (s = { m: m - 1, n: 0, d: 0, x: 0, y: 0 }));
      s.n++;
      if (dist[i] > s.d) {
        s.d = dist[i];
        s.x = x;
        s.y = y;
      }
    }
  /* a muscle gets a name for what the eye sees: much activation on much surface comes first. Little activation beside much of it
     gets none. If both legs do the same with a muscle, one name is enough. */
  const top = A && o.by === "force" ? A.max : 1,
    seen = [...S.values()]
      .filter((s) => s.n > 2.2 * k * k && s.d > 3 * DOT * SMALL * k)
      .map((s) => {
        const m = D.model.muscles[s.m],
          c = A && A.map[m.n],
          v = c ? valueAt(A.T, c, t) : NaN,
          area = s.n / k / k;
        return {
          ...s,
          name: lay.W < 260 ? muscleName(base(m.n)).replace(/ part$/, "") : muscleName(base(m.n)),
          base: base(m.n),
          sd: sideOf(m.n),
          v,
          say: (Math.max(0, v || 0) / top) ** 1.5 * (area / (area + 5)) + 1e-5 * area,
          X: (s.x + 0.5) / k,
          Y: (s.y + 0.5) / k,
        };
      })
      .filter((s) => (!o.only.length || o.only.includes(s.base)) && (s.d > 3 * DOT * k || s.v > 0.5 * top)),
    most = Math.max(0, ...seen.map((s) => s.v || 0)),
    list = seen
      .filter((s) => !(s.v < Math.max(0.05 * top, 0.2 * most)))
      .sort((a, b) => b.say - a.say || b.n - a.n)
      .filter((s, i, l) => !l.slice(0, i).some((q) => q.base === s.base && q.sd !== s.sd && !(Math.abs(q.v - s.v) >= 0.05 * top)))
      .slice(0, n);
  if (!list.length) return [];
  /* how much body lies between every spot and the left edge of the page, row by row */
  const pose = who.pose,
    sum = (f) => {
      const past = new Uint16Array((w + 1) * h);
      for (let y = 0, i = 0, j = 0; y < h; y++, j++) for (let x = 0; x < w; x++, i++, j++) past[j + 1] = past[j] + (f(i) ? 1 : 0);
      return past;
    },
    past = sum((i) => pose[i]),
    /* the muscles of the other leg: a line across them would seem to end there */
    legs = D.model.muscles.map((m) => sideOf(m.n)),
    cross = { r: sum((i) => id[i] && legs[id[i] - 1] === "l"), l: sum((i) => id[i] && legs[id[i] - 1] === "r") };
  /* where a line from the left (0) or from the right (1) reaches each muscle with the least body in its way */
  for (const s of list) s.at = [null, null];
  const of = new Map(list.map((s) => [s.m + 1, s])),
    /* a dot on an arrow of the force would be lost */
    arrows = lay.wires ? lay.wires().filter((l) => l.length === 2) : [],
    struck = (x, y) =>
      arrows.some(([[a, b], [c, d]]) => {
        const ll = (c - a) ** 2 + (d - b) ** 2 || 1,
          u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ll));
        return Math.hypot(x - a - u * (c - a), y - b - u * (d - b)) < 2.8;
      });
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      const s = of.get(id[i]);
      if (!s || dist[i] < Math.max(s.d * 0.62, Math.min(s.d * 0.9, 3 * DOT * k))) continue;
      const j = y * (w + 1),
        z = cross[s.sd],
        over = [
          past[j + x] - past[j] + (z ? 2 * (z[j + x] - z[j]) : 0),
          past[j + w] - past[j + x + 1] + (z ? 2 * (z[j + w] - z[j + x + 1]) : 0),
        ];
      const hit = arrows.length && struck((x + 0.5) / k, (y + 0.5) / k) ? 16 : 0;
      for (const r of [0, 1]) {
        const c = over[r] / k + Math.abs(y - s.y) / k / 6 + hit;
        if (!s.at[r] || c < s.at[r].c) s.at[r] = { c, X: (x + 0.5) / k, Y: (y + 0.5) / k, R: Math.min(DOT, dist[i] / 3 / k) };
      }
    }
  /* in a close view a muscle can lie where the words would stand. Then its line would lead backwards: it is named on the other side,
     or not at all if the other side is far away. */
  /* the words of one side stand in a column that is as wide as its widest name */
  list.slice(0, 2).forEach((s) => (s.first = s.v > 0.5 * top));
  const column = margin + Math.max(...list.map(broad)) + 9;
  for (const s of list) {
    const a = column,
      /* the two muscles that come first keep their names, even at the end of a long line, if they are very active */
      far = (s.first ? 0.8 : 0.5) * lay.W;
    s.bad = [s.at[0].X < a, s.at[1].X > lay.W - a];
    s.out = (s.bad[0] && s.bad[1]) || (s.bad[0] && lay.W - a - s.at[1].X > far) || (s.bad[1] && s.at[0].X - a > far);
  }
  for (let i = list.length - 1; i >= 0; i--) if (list[i].out) list.splice(i, 1);
  if (!list.length) return [];
  const H = lay.H,
    line = pt * PT * 2.75,
    lo = 0.07 * H,
    hi = 0.9 * H,
    room = Math.max(1, Math.floor((H * 0.86) / line)),
    /* labels keep their distance and stay as near to their muscles as they can. top: where the first one may stand */
    spread = (y, top) => {
      for (let q = 0; q < 60; q++) {
        for (let i = 1; i < y.length; i++) {
          const d = line - (y[i] - y[i - 1]);
          if (d > 0) {
            y[i - 1] -= d / 2;
            y[i] += d / 2;
          }
        }
        if (y.length) {
          y[0] = Math.max(top, y[0]);
          y[y.length - 1] = Math.min(hi, y[y.length - 1]);
        }
      }
      return y;
    };
  /* every way to share the names between left and right is tried: little body under the lines, short ways, even sides */
  const tried = [];
  for (let u = 0; u < 1 << list.length; u++) {
    const put = [[], []];
    list.forEach((s, i) => put[(u >> i) & 1].push(s));
    if (put[0].length > room || put[1].length > room) continue;
    let c = Math.max(0, Math.abs(put[0].length - put[1].length) - 2) * 6;
    const ys = put.map((l, r) => {
      l.sort((a, b) => a.at[r].Y - b.at[r].Y);
      /* on the left side the clock may be in the way */
      const y = spread(
        l.map((s) => s.at[r].Y),
        r ? lo : Math.max(lo, left + line * 0.55),
      );
      l.forEach((s, i) => (c += s.at[r].c + 0.35 * Math.abs(y[i] - s.at[r].Y) + (s.bad[r] ? 500 : 0)));
      return y;
    });
    tried.push({ c, put, ys });
  }
  if (!tried.length) return [];
  tried.sort((a, b) => a.c - b.c);
  const place = (l, r) => {
    const need = margin + Math.max(0, ...l.map(broad));
    return r ? Math.min(box[1] + gap, lay.W - need) : Math.max(box[0] - gap, need);
  };
  /* among the best of them: words of a name do not lie on the dot or the line of another one */
  let best = null;
  for (const q of tried.slice(0, 60)) {
    const all = q.put.flatMap((l, r) => {
      const x = place(l, r);
      return l.map((s, i) => {
        const b = broad(s),
          y = q.ys[r][i];
        return {
          d: [s.at[r].X, s.at[r].Y],
          a: [r ? x - 1.6 : x + 1.6, y],
          b: { x: r ? x : x - b, y: y - pt * PT, w: b, h: 2.1 * pt * PT },
        };
      });
    });
    let c = q.c;
    for (const s of all)
      for (const t of all) {
        if (s === t) continue;
        const [x, y] = t.d,
          { b } = s;
        if (x > b.x - 1.5 && x < b.x + b.w + 1.5 && y > b.y - 1.5 && y < b.y + b.h + 1.5) c += 60;
        else if (inBox(t.a, t.d, b)) c += 40;
        /* nor does the line of one name run over the dot of another one */
        const [p, q] = [s.a, s.d],
          ll = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 || 1,
          u = Math.max(0, Math.min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / ll));
        if (Math.hypot(x - p[0] - u * (q[0] - p[0]), y - p[1] - u * (q[1] - p[1])) < 1.7) c += 25;
      }
    if (!best || c < best.c) best = { c, put: q.put, ys: q.ys };
  }
  const out = [];
  /* free: words that would stand on the body are left out, because in some outputs they have no edge. A number: the share of the words
     that may lie on the body. In a narrow picture, words on another active muscle count double: they would seem to be its name. */
  const lively = new Set(free < 0.5 && free !== true ? seen.filter((q) => q.v > 0.3 * top).map((q) => q.m + 1) : []),
    covered = (x, y, r, s) => {
      const a = broad(s),
        [x0, y0, x1, y1] = [r ? x : x - a, y - pt * PT, r ? x + a : x, y + pt * PT * 1.1].map((v) => Math.round(v * k));
      let c = 0;
      for (let j = Math.max(0, y0); j < Math.min(h, y1); j++)
        for (let i = Math.max(0, x0); i < Math.min(w, x1); i++) {
          const q = j * w + i;
          if (pose[q]) c += !s.first && lively.has(id[q]) && id[q] !== s.m + 1 ? 2 : 1;
        }
      return c > (free === true ? 0.06 : s.first ? Math.max(0.6, free) : free) * (x1 - x0) * (y1 - y0);
    };
  best.put.forEach((l, r) => {
    /* the words stay on the page, even where they come close to the body */
    const x = place(l, r),
      y = best.ys[r],
      a = (i) => [r ? x - 4.6 : x + 4.6, y[i]],
      turn = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]),
      e = (i) => [l[i].at[r].X, l[i].at[r].Y];
    /* two lines that cross change places */
    for (let go = 0; go < 40; go++) {
      let done = true;
      for (let i = 0; i < l.length; i++)
        for (let j = i + 1; j < l.length; j++) {
          const [p, q, s, t] = [a(i), e(i), a(j), e(j)];
          if (turn(p, q, s) * turn(p, q, t) < 0 && turn(s, t, p) * turn(s, t, q) < 0) {
            [l[i], l[j]] = [l[j], l[i]];
            done = false;
          }
        }
      if (done) break;
    }
    l.forEach((s, i) => {
      if (!free || !covered(x, y[i], r, s))
        out.push({ ...s, at: undefined, X: s.at[r].X, Y: s.at[r].Y, R: s.at[r].R, r, x, y: y[i] });
    });
  });
  return out;
}
/* the most active muscles of a whole plate, each named once, where a place is free near the pose in which it is most active */
const turned = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]);
/* do two lines cross? does a line run through the words of a name? */
const meet = (p, q, s, t) => turned(p, q, s) * turned(p, q, t) < 0 && turned(s, t, p) * turned(s, t, q) < 0;
const inBox = (p, q, b) => {
  const c = [
    [b.x - 1, b.y - 1],
    [b.x + b.w + 1, b.y - 1],
    [b.x + b.w + 1, b.y + b.h + 1],
    [b.x - 1, b.y + b.h + 1],
  ];
  return c.some((u, i) => meet(p, q, u, c[(i + 1) % 4]));
};
export function tagsOf(who, D, o, L, lay, { n = 2, pt = 9, low, width }) {
  const { w, h } = who,
    k = w / lay.W,
    A = valuesOf(D, o),
    H = pt * PT,
    seen = new Map();
  if (!A) return [];
  for (let i = 0; i < w * h; i++) {
    const m = who.id[i];
    if (!m || !who.flesh[i] || m > D.model.muscles.length) continue;
    const q = m * 256 + who.pose[i],
      s = seen.get(q) || { m: m - 1, i: who.pose[i] - 1, n: 0, x: 0, y: 0 };
    s.n++;
    s.x += i % w;
    s.y += (i / w) | 0;
    seen.set(q, s);
  }
  const all = [...seen.values()]
    .filter((s) => s.n > 7 * k * k)
    .map((s) => {
      const m = D.model.muscles[s.m],
        c = A.map[m.n],
        T = lay.tiles[s.i];
      return {
        ...s,
        v: c && T ? (valueAt(A.T, c, T.t) || 0) / (o.by === "force" ? A.max : 1) : 0,
        name: muscleName(base(m.n)),
        b: base(m.n),
      };
    })
    .filter((s) => s.v > 0.3 && (!o.only.length || o.only.includes(s.b)))
    /* what lights up on much surface comes before a sliver of a muscle that is a little more active */
    .map((s) => ({ ...s, say: (s.v * s.n) / (s.n + 30 * k * k) }))
    .sort((a, b) => b.say - a.say);
  /* the arrows and curves of the force */
  const wire = new Uint8Array(w * h);
  for (const l of lay.wires ? lay.wires() : [])
    for (let i = 1; i < l.length; i++) {
      const [[a, b], [c, d]] = [l[i - 1], l[i]],
        m = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) * k));
      for (let j = 0; j <= m; j++) {
        const x = Math.round((a + ((c - a) * j) / m) * k),
          y = Math.round((b + ((d - b) * j) / m) * k);
        if (x >= 0 && y >= 0 && x < w && y < h) wire[y * w + x] = 1;
      }
    }
  /* rows of pixels summed up, so that a box is tested in one step */
  const table = (on) => {
      const full = new Uint32Array((w + 1) * (h + 1));
      for (let y = 0; y < h; y++)
        for (let x = 0, r = 0; x < w; x++) {
          r += on[y * w + x] ? 1 : 0;
          full[(y + 1) * (w + 1) + x + 1] = full[y * (w + 1) + x + 1] + r;
        }
      return (x0, y0, x1, y1) => {
        const c = (v, m) => Math.max(0, Math.min(m, Math.round(v * k))),
          [a, b, d, e] = [c(x0, w), c(y0, h), c(x1, w), c(y1, h)];
        return full[e * (w + 1) + d] - full[b * (w + 1) + d] - full[e * (w + 1) + a] + full[b * (w + 1) + a];
      };
    },
    body = table(who.pose),
    wires = table(wire),
    /* the place where the line meets a muscle: well inside it, near its middle, and beside the arrows */
    spot = (s) => {
      const X = s.x / s.n,
        Y = s.y / s.n,
        me = (x, y) => x >= 0 && y >= 0 && x < w && y < h && who.id[y * w + x] === s.m + 1 && who.pose[y * w + x] === s.i + 1,
        far = Math.ceil(5 * k),
        step = Math.max(1, Math.round(0.5 * k));
      let best = null;
      for (let y = Math.round(Y) % step; y < h; y += step)
        for (let x = Math.round(X) % step; x < w; x += step) {
          if (!me(x, y)) continue;
          let r = 1;
          while (r < far && me(x - r, y) && me(x + r, y) && me(x, y - r) && me(x, y + r)) r++;
          const u = (x + 0.5) / k,
            v = (y + 0.5) / k,
            c = Math.min(r / k, 3) * 5 - Math.hypot(x - X, y - Y) / k / 3 - (wires(u - 2.4, v - 2.4, u + 2.4, v + 2.4) ? 14 : 0);
          if (r / k > DOT && (!best || c > best.c)) best = { c, u, v };
        }
      return best ? [best.u, best.v] : null;
    },
    out = [],
    done = new Set();
  for (const s of all) {
    const group = s.name.split(",")[0];
    if (out.length >= n) break;
    if (done.has(group)) continue;
    const words = group.split(" "),
      forms = [[group], ...(words.length > 1 ? [[words[0], words.slice(1).join(" ")]] : [])],
      at = spot(s);
    if (!at) continue;
    const [X, Y] = at;
    let best = null;
    for (const l of forms) {
      const W1 = Math.max(...l.map((t) => width(t, { pt }))),
        H1 = H * 1.18 * l.length;
      /* all lines of the words stay above the ground, under which the times stand */
      for (let y = 7; y < Math.min(low - 4, lay.H * 0.82) && y + H1 < low - 1; y += 2)
        for (let x = 6; x + W1 < lay.W - 6; x += 2) {
          const dx = Math.max(x - X, 0, X - x - W1),
            dy = Math.max(y - Y, 0, Y - y - H1),
            d = Math.hypot(dx, dy);
          if (d > 62 || (best && d > best.c)) continue;
          if (body(x - 1.6, y - 1.2, x + W1 + 1.6, y + H1 + 1.2)) continue;
          if (out.some((q) => x < q.x + q.w + 3 && x + W1 > q.x - 3 && y < q.y + q.h + 2 && y + H1 > q.y - 2)) continue;
          /* no line of the force through the words, if there is another place */
          const struck = wires(x - 0.8, y - 0.4, x + W1 + 0.8, y + H1 + 0.4) ? 24 : 0;
          if (best && d + struck > best.c) continue;
          /* the line leads from the middle of a side of the words to the muscle; body under it counts against the place */
          const ends = [
            X < x && [x - 1.2, y + H1 / 2, "r"],
            X > x + W1 && [x + W1 + 1.2, y + H1 / 2, "l"],
            Y > y + H1 && [x + W1 / 2, y + H1 + 0.8, "c"],
            Y < y && [x + W1 / 2, y - 0.6, "c"],
          ].filter(Boolean);
          for (const [ex, ey, al] of ends) {
            let u = 0,
              z = 0;
            const N = 24;
            for (let i = 1; i < N; i++) {
              const a = Math.floor((ex + ((X - ex) * i) / N) * k),
                b = Math.floor((ey + ((Y - ey) * i) / N) * k),
                q = b * w + a;
              if (who.pose[q] && who.id[q] !== s.m + 1) u++;
              if (
                wires(
                  ex + ((X - ex) * i) / N - 0.5,
                  ey + ((Y - ey) * i) / N - 0.5,
                  ex + ((X - ex) * i) / N + 0.5,
                  ey + ((Y - ey) * i) / N + 0.5,
                )
              )
                z = 1;
            }
            const D1 = Math.hypot(ex - X, ey - Y),
              /* two lines that cross would be read the wrong way round */
              tie = out.some((q) => meet([ex, ey], [X, Y], q.from, q.to) || inBox([ex, ey], [X, Y], q)) ? 60 : 0,
              c = D1 + (u / N) * D1 * 2.2 + (l.length - 1) * 2 + struck + 7 * z + tie;
            if (!best || c < best.c) best = { c, x, y, w: W1, h: H1, l, from: [ex, ey], to: [X, Y], al };
          }
        }
    }
    if (best && best.c < 84) {
      done.add(group);
      out.push(best);
    } else done.add(group);
  }
  return out;
}
export function drawTags(p, list, L, pt) {
  for (const s of list) {
    edged(p, [s.from, s.to], { w: 0.6, c: L.ink, edge: L.bg, edgeW: 0.45 });
    p.dot(...s.to, 1.1, { c: L.bg });
    p.dot(...s.to, 0.7, { c: L.ink });
    s.l.forEach((t, i) => {
      const x = s.al === "r" ? s.x : s.al === "l" ? s.x + s.w : s.x + s.w / 2;
      p.text(x, s.y + pt * PT * (0.92 + 1.18 * i), t, {
        pt,
        c: L.ink,
        al: s.al === "r" ? "l" : s.al === "l" ? "r" : "c",
        halo: L.bg,
      });
    });
  }
}
/* the room that the words of a name take on the page: [left, top, right, bottom] */
export function nameBox(p, s, S, pt) {
  const v = isFinite(s.v),
    tw = p.width(S && S.force ? WIDE : "0.00", { pt: pt - 1, b: true }),
    low = v ? tw + (S ? 1.8 + BAR + (WORD[s.sd] ? 1.8 + p.width(WORD[s.sd], { pt: pt - 1 }) : 0) : 0) : 0,
    w = Math.max(p.width(s.name, { pt }), low),
    top = s.y - 0.25 - pt * PT * 0.8,
    foot = v ? s.y + pt * PT * 1.02 + 0.6 : s.y + 0.6;
  return s.r ? [s.x, top, s.x + w, foot] : [s.x - w, top, s.x, foot];
}
export function drawNames(p, list, L, S, pt) {
  for (const s of list) {
    const al = s.r ? "l" : "r",
      v = isFinite(s.v) ? (S && S.force ? newton(s.v, S.max) : s.v.toFixed(2)) : "",
      g = 1.6,
      x0 = s.r ? s.x - g : s.x + g,
      mid = s.r ? s.x - g - 3 : s.x + g + 3;
    edged(
      p,
      [
        [x0, s.y],
        [mid, s.y],
        [s.X, s.Y],
      ],
      { w: 0.55, c: L.ink, edge: L.bg, edgeW: 0.45 },
    );
    p.dot(s.X, s.Y, s.R || DOT, { c: L.bg });
    p.dot(s.X, s.Y, 0.63 * (s.R || DOT), { c: L.ink });
    p.text(s.x, s.y - 0.25, s.name, { pt, al, c: L.ink, halo: L.bg });
    if (v) {
      const y = s.y + pt * PT * 1.02,
        w = BAR,
        f = Math.max(0, Math.min(1, S && S.force ? s.v / S.max : s.v)),
        tw = p.width(S && S.force ? WIDE : "0.00", { pt: pt - 1, b: true });
      p.text(s.x, y, v, { pt: pt - 1, b: true, al, c: L.ink, halo: L.bg });
      if (S) {
        const bx = s.r ? s.x + tw + 1.8 : s.x - tw - 1.8 - w,
          h = 1.5;
        p.rect(bx, y - h - 0.35, w, h, { c: L.faint });
        if (L.id === "line") {
          /* engraved like the muscle: the share of ink is the value */
          const d = 0.72,
            n = Math.round((w * f) / d);
          for (let i = 0; i < n; i++) p.rect(bx + d * (i + 0.5 - f / 2), y - h - 0.35, d * f, h, { c: L.ink });
        } else p.rect(bx, y - h - 0.35, w * f, h, { c: L.sc.css(f) });
        if (WORD[s.sd]) p.text(s.r ? bx + w + 1.8 : bx - 1.8, y, WORD[s.sd], { pt: pt - 1, al, c: L.soft, halo: L.bg });
      }
    }
  }
}
/* notes down what a layout draws, in the units of the page, instead of drawing it: for a scene that is built elsewhere */
export class Notes {
  constructor(bg, width, dry) {
    this.solid = !dry;
    this.bg = bg;
    this.w = width;
    this.items = [];
    this.back = false;
  }
  width(s, o) {
    return this.w(s, o);
  }
  put(q) {
    this.items.push(this.back ? { ...q, back: 1 } : q);
  }
  /* a transparent colour becomes the colour that is seen on the page */
  tint(c, a = 1) {
    if (a >= 1) return c;
    const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
      [x, y] = [n(c), n(this.bg)];
    return (
      "#" +
      x
        .map((v, i) =>
          Math.round(y[i] + a * (v - y[i]))
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  }
  text(x, y, s, o = {}) {
    if (o.c === this.bg) return;
    const w = o.al === "r" ? this.width(s, o) : o.al === "c" ? this.width(s, o) / 2 : 0;
    this.put({ k: "text", x: x - w, y, s, w: this.width(s, o), pt: o.pt || 7, b: !!o.b, c: o.c || "#000000", rot: o.rot || 0 });
  }
  line(p, o = {}) {
    /* the edge of a line has the colour of the page, and it is needed on a dark muscle */
    if ((o.c === this.bg && !o.keep) || p.length < 2) return;
    if (o.dash) {
      /* dashes and dots become short lines */
      const { dash, ...q } = o,
        [on, off] = dash.map((d) => d * PT);
      let left = on,
        ink = true,
        now = [p[0]];
      for (let i = 1; i < p.length; i++) {
        let [x, y] = p[i - 1],
          l = Math.hypot(p[i][0] - x, p[i][1] - y);
        while (l > left) {
          const f = left / l;
          x += (p[i][0] - x) * f;
          y += (p[i][1] - y) * f;
          l -= left;
          if (ink) {
            now.push([x, y]);
            /* a dot as wide as the line */
            const w = ((o.w ?? 0.5) * PT) / 2;
            if (on < w)
              now = [
                [x - w, y],
                [x + w, y],
              ];
            this.line(now, q);
          }
          ink = !ink;
          left = ink ? on : off;
          now = [[x, y]];
        }
        left -= l;
        if (ink) now.push(p[i]);
      }
      if (ink && now.length > 1) this.line(now, q);
      return;
    }
    this.put({ k: "line", p, w: o.w ?? 0.5, c: this.tint(o.c || "#000000", o.a) });
  }
  poly(p, o = {}) {
    if (o.keep || o.c !== this.bg) this.put({ k: "area", p, c: this.tint(o.c, o.a) });
  }
  rect(x, y, w, h, o = {}) {
    this.poly(
      [
        [x, y + h],
        [x + w, y + h],
        [x + w, y],
        [x, y],
      ],
      o,
    );
  }
  dot(x, y, r, o = {}) {
    this.poly(
      [...Array(20)].map((_, i) => [x + r * Math.cos((-Math.PI * i) / 10), y + r * Math.sin((-Math.PI * i) / 10)]),
      /* the ring around a dot has the colour of the page, and it is needed on a dark muscle */
      { ...o, keep: true },
    );
  }
  clip(x, y, w, h, f) {
    f();
  }
  area() {}
  image() {}
}

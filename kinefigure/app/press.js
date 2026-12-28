/* The press develops the pictures: every pose gets a quick version first and then gets finer. Then the poses are put together. */
import { Studio } from "./gl.js";
import { colourOf, thickOf, workOf } from "./stage.js";
import { base } from "./names.js";
/* GAP: the edge in the colour of the page around the body in front, in units of the page */
const PT = 25.4 / 72,
  GAP = 0.45;
/* screen colours as light */
const LIN = Float32Array.from({ length: 256 }, (_, i) => (i < 11 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
/* ---------- the press: every picture gets a quick version first and then gets finer */
/* the poses from the hindmost to the one in front (front in stage.js decides) */
const layers = (lay) => lay.tiles.map((T, n) => ({ T, n })).sort((a, b) => (a.T.up ?? a.n) - (b.T.up ?? b.n));
export class Press {
  constructor(opt) {
    this.st = new Studio(null, opt);
    this.pics = new Map();
    this.queue = [];
    this.job = null;
    this.id = 0;
    this.scale = 1;
    this.levels = new Map();
    this.near = new Map();
  }
  bones(D) {
    D.uid = D.uid || ++this.id;
    const k = [...D.body.off].sort().join() + "|" + D.uid;
    if (this.bk !== k) {
      this.st.setBones(D.body.visible());
      this.bk = k;
      this.forget();
    }
  }
  forget() {
    for (const p of this.pics.values()) this.st.free(p.tx);
    this.pics.clear();
  }
  sig(o, L, T, w, h) {
    const c = T.cam,
      r = (v) => v.toFixed(4);
    return [
      this.bk,
      L.id,
      L.tint,
      o.plain,
      o.fine,
      o.bump,
      T.t.toFixed(5),
      c.eye.map(r).join(),
      c.dir.map(r).join(),
      r(c.h),
      c.persp,
      T.win.map(r).join(),
      w,
      h,
      o.muscles,
      o.size,
      o.by,
      (o.only || []).join(),
      o.bones,
      (T.marks || []).map((x) => x.m + x.k).join(),
    ].join("|");
  }
  prepare(D, o, L, T, film) {
    const mus = o.muscles && D.model.muscles.length > 0;
    if (mus) {
      const key = [D.uid, T.t.toFixed(5), L.id, L.tint, o.size, o.by, o.plain, o.fine, (o.only || []).join()].join("|");
      this.st.muscleSet(
        key,
        () =>
          D.body.solids(T.P, {
            size: thickOf(o),
            colour: colourOf(D, o, L)(T.t),
            /* the engraved look has a grey tone of its own for muscles without a value */
            act: workOf(D, o, L.id === "line" ? -1 : 0)(T.t),
            tendon: L.ten,
            line: 0.0022,
            plain: !!o.plain,
            fine: o.fine || 1,
            rings: L.id === "line",
            /* muscles that were not chosen are not there at all */
            show: o.only && o.only.length ? (m) => o.only.includes(base(m.n)) : undefined,
            quick: !!film,
          }),
        film,
      );
    }
    return {
      mats: T.P.mats,
      centre: T.P.centre,
      radius: T.P.radius + 0.14,
      floor: D.floor,
      muscles: mus,
      bones: o.bones !== false,
      marks: mus ? T.marks : null,
    };
  }
  look(L, lay, o) {
    return {
      ...L,
      ground: lay.ground ? L.ground : 0,
      /* engraved lines are as far apart on the page whatever the size of the body */
      uInk: L.uInk ? (lay.hatch || 1.15) / lay.mm : 0,
      uBump: L.uBump * (o.bump ?? 1),
      uGrain: L.uGrain * (o.bump ?? 1),
    };
  }
  pic(o, L, T, k) {
    const w = Math.max(1, Math.round(T.rect[2] * k)),
      h = Math.max(1, Math.round(T.rect[3] * k)),
      s = this.sig(o, L, T, w, h);
    let p = this.pics.get(s);
    if (!p) {
      p = { n: 0, tx: null, w, h };
      this.pics.set(s, p);
    }
    T.pic = p;
    return p;
  }
  /* forgets old pictures once they fill about 150 MB */
  clean(lay) {
    let bytes = 0;
    for (const p of this.pics.values()) bytes += p.tx ? p.tx.w * p.tx.h * 8 : 0;
    if (bytes < 30e7 && this.pics.size < 200) return;
    const live = new Set(lay.tiles.map((T) => T.pic));
    for (const [s, p] of this.pics) {
      if (live.has(p)) continue;
      bytes -= p.tx ? p.tx.w * p.tx.h * 8 : 0;
      this.st.free(p.tx);
      this.pics.delete(s);
      if (bytes < 2e8 && this.pics.size < 120) break;
    }
  }
  /* Light must not change what a colour says. A small trial picture shows how bright each muscle comes out from this side. Its colour is
     then raised or lowered so that the middle of what can be seen of it has the colour of the scale; within a muscle light and shade stay.
     Not in films: from one moment to the next the light on a small piece of muscle changes in steps, and it would flicker.
     Not where one colour stands for no value: there light may separate the muscles.
     n: directions of light for the trial; 0: only what is known already. h0: height of the picture that is meant, in pixels */
  level(D, o, L, lay, T, S, n, h0) {
    if (!S.muscles || L.uInk || lay.k === "film" || o.by === "one") return null;
    const c = T.cam,
      W = T.win,
      here = [this.bk, L.id, T.t.toFixed(5)].join("|"),
      /* under the hand: what was right before the body began to turn, and less of it the farther it has turned (none after 40 degrees) */
      before = () => {
        const q = this.near.get(here);
        if (!q) return null;
        const f = 1 - Math.acos(Math.min(1, q.d[0] * c.dir[0] + q.d[1] * c.dir[1] + q.d[2] * c.dir[2])) / 0.7;
        return f > 0.999 ? q.g : f > 0 ? q.g.map((x) => x ** f) : null;
      };
    if (o.moving) return before();
    const grain = (c.h * (W[3] - W[2])) / h0,
      r = (v) => v.toFixed(3),
      key = [
        this.bk,
        L.id,
        T.t.toFixed(5),
        ...c.eye.map(r),
        ...c.dir.map(r),
        r(c.h),
        c.persp,
        T.win.map(r).join(),
        o.size,
        o.plain,
        (o.only || []).join(),
        o.bones,
        o.bump,
        grain.toPrecision(2),
      ].join("|"),
      known = this.levels.get(key);
    if (known) this.near.set(here, { g: known, d: c.dir });
    if (known || !n) return known || before();
    const a = T.rect[2] / T.rect[3],
      h = Math.max(24, Math.round(Math.sqrt(9e4 / a))),
      w = Math.max(24, Math.round(h * a)),
      R = this.st.trial(S, c, [W[0], W[1], 1 - W[3], 1 - W[2]], this.look(L, lay, o), w, h, n, grain),
      g = new Float32Array(2048).fill(1),
      all = new Map();
    for (let y = 1, i = w + 1; y < h - 1; y++, i += 2)
      for (let x = 1; x < w - 1; x++, i++) {
        const j = 4 * i,
          m = R.id[j] + 256 * R.id[j + 1];
        if (!m || R.id[j + 3] < 200) continue;
        const same = (q) => R.id[4 * q] + 256 * R.id[4 * q + 1] === m,
          v = (LIN[R.c[j]] * 0.2126 + LIN[R.c[j + 1]] * 0.7152 + LIN[R.c[j + 2]] * 0.0722) / R.grey;
        let l = all.get(m);
        if (!l) all.set(m, (l = { a: [], b: [] }));
        l.a.push(v);
        if (same(i - 1) && same(i + 1) && same(i - w) && same(i + w)) l.b.push(v);
      }
    for (const [m, l] of all) {
      /* the places inside a muscle count; of a very thin strip all of them, and the less the fewer there are */
      const v = l.b.length > 11 ? l.b : l.a,
        s = v.length / (v.length + 6);
      v.sort((x, y) => x - y);
      const mid = v[v.length >> 1];
      if (mid > 0) g[m] = Math.min(3, Math.max(0.6, mid ** -s));
    }
    this.levels.set(key, g);
    this.near.set(here, { g, d: c.dir });
    for (const m of [this.levels, this.near]) if (m.size > 400) m.delete(m.keys().next().value);
    return g;
  }
  start(D, o, L, lay, T, k, f, film, n = 0) {
    const S = this.prepare(D, o, L, T, film),
      w = T.pic.w,
      h = T.pic.h,
      t = this.st.tile,
      g = Math.min(f, t / w, t / h);
    this.st.gains(film ? null : this.level(D, o, L, lay, T, S, n, h * g));
    this.st.begin(S, T.cam, Math.max(1, Math.round(w * g)), Math.max(1, Math.round(h * g)), this.look(L, lay, o));
    this.st.px = k * PT * g;
    const W = T.win;
    this.st.win = [W[0], W[1], 1 - W[3], 1 - W[2]];
  }
  keep(p, n) {
    p.tx = this.st.store(p.tx, n === 0);
    p.n = n;
  }
  /* all finished poses of a layout together on one plate, w x h pixels large */
  sheet(lay, w, h) {
    const l = [];
    for (const { T } of layers(lay))
      if (!T.hide && T.pic && T.pic.tx)
        l.push({
          p: T.pic.tx,
          at: [T.rect[0] / lay.W, 1 - (T.rect[1] + T.rect[3]) / lay.H, (T.rect[0] + T.rect[2]) / lay.W, 1 - T.rect[1] / lay.H],
        });
    if (!l.length) return null;
    const cv = this.st.merge(l, w, h, (GAP * w) / lay.W);
    return {
      cv,
      glow: lay.glow ? bloom([{ ...this.st.glow(h / 90), x: 0, y: 0 }], Math.round(w / (h / 90)), 90, lay.glow) : null,
    };
  }
  /* which muscle is seen at every spot of the page, where poses overlap the same one as in the picture.
     id: number of the muscle from 1, 0 for none; pose: number of the tile from 1, 0 for the page itself */
  who(D, o, L, lay, w) {
    this.bones(D);
    this.job = null;
    const h = Math.round((w * lay.H) / lay.W),
      id = new Uint16Array(w * h),
      pose = new Uint8Array(w * h),
      flesh = new Uint8Array(w * h),
      k = w / lay.W;
    layers(lay).forEach(({ T, n }) => {
      if (T.hide) return;
      const x0 = Math.max(0, Math.floor(T.rect[0] * k)),
        y0 = Math.max(0, Math.floor(T.rect[1] * k)),
        x1 = Math.min(w, Math.ceil((T.rect[0] + T.rect[2]) * k)),
        y1 = Math.min(h, Math.ceil((T.rect[1] + T.rect[3]) * k)),
        tw = x1 - x0,
        th = y1 - y0;
      if (tw < 1 || th < 1) return;
      const W = T.win,
        fx = (v) => W[0] + ((W[1] - W[0]) * (v / k - T.rect[0])) / T.rect[2],
        fy = (v) => 1 - (W[2] + ((W[3] - W[2]) * (v / k - T.rect[1])) / T.rect[3]),
        px = this.st.who(this.prepare(D, o, L, T), T.cam, tw, th, [fx(x0), fx(x1), fy(y1), fy(y0)]);
      for (let y = 0; y < th; y++)
        for (let x = 0, a = 4 * tw * (th - 1 - y), b = (y0 + y) * w + x0; x < tw; x++, a += 4, b++)
          if (px[a + 3]) {
            id[b] = px[a] + 256 * px[a + 1];
            pose[b] = n + 1;
            flesh[b] = px[a + 3] > 200 ? 1 : 0;
          }
    });
    return { w, h, id, pose, flesh };
  }
  /* all at once and without shadows, while the hand is on the picture */
  fast(D, o, L, lay, k, f) {
    this.bones(D);
    this.job = null;
    this.queue = [];
    for (const T of lay.tiles) {
      const p = this.pic(o, L, T, k);
      if (p.n > 0) continue;
      this.start(D, o, L, lay, T, k, f);
      this.st.step(1, true);
      this.keep(p, 0.5);
    }
    this.clean(lay);
  }
  /* one body in motion: as many directions of light as the graphics card can do between two frames */
  live(D, o, L, lay, k, n) {
    this.bones(D);
    this.job = null;
    this.queue = [];
    const T = lay.tiles[0];
    T.pic = this.film = this.film || { n: 0, tx: null };
    T.pic.w = Math.max(1, Math.round(T.rect[2] * k));
    T.pic.h = Math.max(1, Math.round(T.rect[3] * k));
    /* two of every five lights are the lamp, so only whole fives keep the brightness steady */
    const now = performance.now();
    let hasty = n < (this.hasty ? 9 : 4.5);
    if (this.hasty && !hasty) {
      if (now < (this.holdTill || 0)) hasty = true;
      else this.triedAt = now;
    } else if (!this.hasty && hasty) {
      /* the fine picture was too slow: each failed try waits four times longer for the next */
      this.holdFor = this.triedAt && now - this.triedAt < 3000 ? Math.min(6e5, (this.holdFor || 5000) * 4) : 5000;
      this.holdTill = now + this.holdFor;
    }
    this.hasty = hasty;
    this.start(D, o, L, lay, T, k, this.hasty ? 0.75 : 1, true);
    this.st.step(this.hasty ? 1 : Math.max(5, Math.round(n / 5) * 5), this.hasty);
    this.keep(T.pic, 0);
  }
  /* starts whatever is missing: first with few directions of light, then with many */
  plan(D, o, L, lay, k, goals) {
    this.bones(D);
    this.job = null;
    this.queue = [];
    const l = lay.tiles.map((T) => ({ T, p: this.pic(o, L, T, k) }));
    this.clean(lay);
    for (const n of goals) for (const x of l) if (x.p.n < n) this.queue.push({ ...x, D, o, L, lay, k, goal: n });
    return this.queue.length;
  }
  work(steps) {
    if (!this.job) {
      let q;
      while ((q = this.queue.shift()) && q.p.n >= q.goal);
      if (!q) return null;
      this.job = q;
      this.start(q.D, q.o, q.L, q.lay, q.T, q.k, 1, false, q.goal === 1 ? 0 : q.goal <= 15 ? 5 : 15);
    }
    const j = this.job,
      n = j.goal === 1 ? (this.st.step(1, true), 1) : this.st.step(Math.min(steps, j.goal - this.st.job.k));
    if (n >= j.goal) {
      this.keep(j.p, j.goal);
      this.job = null;
      return j;
    }
    return false;
  }
  get busy() {
    return !!this.job || this.queue.length > 0;
  }
  /* a whole layout at any size, for saving: drawn in blocks, so that the size of the graphics memory does not matter */
  async finish(D, o, L, lay, k, n, tick) {
    this.bones(D);
    this.job = null;
    this.queue = [];
    const st = this.st,
      t = st.tile - (st.tile % 16) - 112,
      w = Math.max(1, Math.round(lay.W * k)),
      h = Math.max(1, Math.round(lay.H * k)),
      LL = this.look(L, lay, o),
      c = document.createElement("canvas"),
      blocks = [],
      glows = [];
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    if (!g) throw new Error("This picture is too large for this device. Choose a smaller one.");
    for (let y = 0; y < h; y += t)
      for (let x = 0; x < w; x += t) {
        const bw = Math.min(t, w - x),
          bh = Math.min(t, h - y),
          l = [];
        for (const { T } of layers(lay)) {
          const [rx, ry, rw, rh] = T.rect.map((v) => v * k),
            /* a little more than the block, because hollows look at their neighbourhood */
            m = 50,
            inside = Math.min(x + bw, rx + rw) - Math.max(x, rx) >= 1 && Math.min(y + bh, ry + rh) - Math.max(y, ry) >= 1,
            a = Math.max(x - m, Math.floor(rx)),
            b = Math.max(y - m, Math.floor(ry)),
            e = Math.min(x + bw + m, Math.ceil(rx + rw)),
            f = Math.min(y + bh + m, Math.ceil(ry + rh));
          if (inside) l.push({ T, a, b, e, f, r: [rx, ry, rw, rh] });
        }
        if (l.length) blocks.push({ x, y, bw, bh, l });
      }
    const total = blocks.reduce((s, b) => s + b.l.reduce((q, r) => q + (r.e - r.a) * (r.f - r.b), 0), 0) || 1,
      tmp = (this.tmp = this.tmp || []);
    let done = 0;
    for (const { x, y, bw, bh, l } of blocks) {
      const list = [];
      for (let i = 0; i < l.length; i++) {
        const { T, a, b, e, f, r } = l[i],
          S = this.prepare(D, o, L, T),
          W = T.win,
          tw = e - a,
          th = f - b,
          fx = (v) => W[0] + ((W[1] - W[0]) * (v - r[0])) / r[2],
          fy = (v) => 1 - (W[2] + ((W[3] - W[2]) * (v - r[1])) / r[3]);
        st.gains(o.moving ? null : this.level(D, o, L, lay, T, S, n < 20 ? 5 : 15, r[3]));
        st.px = k * PT;
        st.begin(S, T.cam, tw, th, LL);
        st.win = [fx(a), fx(e), fy(f), fy(b)];
        while (st.job.k < n) {
          st.step(Math.min(this.gulp || 8, n - st.job.k));
          if (tick && (await tick((done + ((tw * th) / total) * (st.job.k / n) * total) / total)) === false) return null;
        }
        done += tw * th;
        tmp[i] = st.store(tmp[i]);
        list.push({ p: tmp[i], at: [(a - x) / bw, 1 - (f - y) / bh, (e - x) / bw, 1 - (b - y) / bh] });
      }
      g.drawImage(st.merge(list, bw, bh, GAP * k), x, y);
      if (lay.glow) glows.push({ ...st.glow(h / 90), x, y: h - y - bh });
    }
    tmp.forEach((p) => st.free(p));
    this.tmp = [];
    return { cv: c, glow: lay.glow ? bloom(glows, Math.round(w / (h / 90)), 90, lay.glow, h / 90) : null };
  }
}
/* the light around active muscles: small pictures of what shines, blurred wide and narrow. It lies behind the bodies. */
function bloom(parts, w, h, force, n = 1) {
  const A = new Float32Array(w * h * 3);
  for (const { px, w: pw, h: ph, x, y } of parts)
    for (let j = 0; j < ph; j++)
      for (let i = 0; i < pw; i++) {
        const u = Math.round(x / n) + i,
          v = h - 1 - (Math.round(y / n) + j);
        if (u < 0 || v < 0 || u >= w || v >= h) continue;
        for (let c = 0; c < 3; c++) A[3 * (v * w + u) + c] = px[4 * (j * pw + i) + c] / 255;
      }
  const blur = (S, r) => {
      const K = [];
      let s = 0;
      for (let i = -3 * r; i <= 3 * r; i++) {
        const k = Math.exp((-i * i) / (2 * r * r));
        K.push(k);
        s += k;
      }
      let a = S;
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ]) {
        const o = new Float32Array(a.length);
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++)
            for (let c = 0; c < 3; c++) {
              let q = 0;
              for (let i = 0; i < K.length; i++) {
                const u = x + dx * (i - 3 * r),
                  v = y + dy * (i - 3 * r);
                if (u >= 0 && v >= 0 && u < w && v < h) q += K[i] * a[3 * (v * w + u) + c];
              }
              o[3 * (y * w + x) + c] = q / s;
            }
        a = o;
      }
      return a;
    },
    b1 = blur(A, 2),
    b2 = blur(b1, 6),
    cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d"),
    I = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    for (let c = 0; c < 3; c++) I.data[4 * i + c] = Math.min(255, 255 * force * (0.35 * b1[3 * i + c] + 0.75 * b2[3 * i + c]));
    I.data[4 * i + 3] = 255;
  }
  g.putImageData(I, 0, 0);
  return cv;
}
/* put everything together with one of the drawing layers. body: from sheet() or finish(); flat: a picture that holds all but the letters */
export function compose(p, lay, body, flat) {
  p.rect(0, 0, lay.W, lay.H, { c: lay.bg });
  if (flat) {
    p.image(flat.cv, ...flat.r);
    lay.over(p);
    return;
  }
  if (body && body.glow) p.image(body.glow, 0, 0, lay.W, lay.H, "lighten");
  lay.under(p);
  if (body) p.image(body.cv, 0, 0, lay.W, lay.H);
  lay.over(p);
}

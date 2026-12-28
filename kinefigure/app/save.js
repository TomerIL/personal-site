/* Files that leave the page: PNG, TIFF, SVG, PDF and MP4. Everything is made on the device. */
import { Screen, Svg, Pdf } from "./paint.js";
import { film } from "./film.js";
import { compose } from "./press.js";
const enc = new TextEncoder();
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return (u) => {
    let c = 0xffffffff;
    for (let i = 0; i < u.length; i++) c = t[(c ^ u[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
})();
const chunk = (type, data) => {
  const o = new Uint8Array(12 + data.length),
    d = new DataView(o.buffer);
  d.setUint32(0, data.length);
  o.set(enc.encode(type), 4);
  o.set(data, 8);
  d.setUint32(8 + data.length, CRC(o.subarray(4, 8 + data.length)));
  return o;
};
/* draws in the layout's own units; z makes the page smaller or larger as a whole, letters and lines too */
export class Zoom {
  constructor(p, z) {
    this.p = p;
    this.z = z;
  }
  q(a) {
    return a.map((v) => [v[0] * this.z, v[1] * this.z]);
  }
  o(o = {}) {
    const z = this.z,
      r = { ...o };
    r.w = (o.w ?? 0.5) * z;
    r.pt = (o.pt || 7) * z;
    if (o.dash) r.dash = o.dash.map((d) => d * z);
    return r;
  }
  line(a, o) {
    this.p.line(this.q(a), this.o(o));
  }
  poly(a, o) {
    this.p.poly(this.q(a), o);
  }
  rect(x, y, w, h, o) {
    const z = this.z;
    this.p.rect(x * z, y * z, w * z, h * z, o);
  }
  text(x, y, s, o) {
    this.p.text(x * this.z, y * this.z, s, this.o(o));
  }
  width(s, o) {
    return this.p.width(s, this.o(o)) / this.z;
  }
  dot(x, y, r, o) {
    const z = this.z;
    this.p.dot(x * z, y * z, r * z, o);
  }
  area(a, y0, y1, css) {
    this.p.area(this.q(a), y0 * this.z, y1 * this.z, css);
  }
  image(c, x, y, w, h, ...r) {
    const z = this.z;
    this.p.image(c, x * z, y * z, w * z, h * z, ...r);
  }
  clip(x, y, w, h, f) {
    const z = this.z;
    this.p.clip(x * z, y * z, w * z, h * z, f);
  }
}
/* several files in one folder, as a .zip without further compression */
export async function zipped(folder, files) {
  const parts = [],
    list = [],
    word = (n, v) => {
      const b = new Uint8Array(n);
      for (let i = 0; i < n; i++) b[i] = (v >>> (8 * i)) & 255;
      return b;
    },
    d = new Date(),
    day = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
    hour = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  let at = 0;
  for (const k in files) {
    const u = typeof files[k] === "string" ? enc.encode(files[k]) : new Uint8Array(await files[k].arrayBuffer()),
      name = enc.encode(folder + "/" + k);
    const c = CRC(u);
    const head = [
      word(2, 20),
      word(2, 0x0800),
      word(2, 0),
      word(2, hour),
      word(2, day),
      word(4, c),
      word(4, u.length),
      word(4, u.length),
      word(2, name.length),
      word(2, 0),
    ];
    parts.push(word(4, 0x04034b50), ...head, name, u);
    list.push(word(4, 0x02014b50), word(2, 20), ...head, word(2, 0), word(2, 0), word(2, 0), word(4, 0), word(4, at), name);
    at += 30 + name.length + u.length;
  }
  const n = Object.keys(files).length,
    size = list.reduce((s, x) => s + x.length, 0);
  return new Blob(
    [
      ...parts,
      ...list,
      word(4, 0x06054b50),
      word(2, 0),
      word(2, 0),
      word(2, n),
      word(2, n),
      word(4, size),
      word(4, at),
      word(2, 0),
    ],
    {
      type: "application/zip",
    },
  );
}
/* the whole page as pixels */
export async function pixels(press, D, o, L, lay, k, n, tick) {
  const body = lay.tiles.length ? await press.finish(D, o, L, lay, k, n, tick) : undefined;
  if (body === null) return null;
  const c = document.createElement("canvas");
  c.width = Math.round(lay.W * k);
  c.height = Math.round(lay.H * k);
  const g = c.getContext("2d", { alpha: false, willReadFrequently: true });
  if (!g || !c.width) throw new Error("This picture is too large for this device. Choose a smaller one.");
  /* the last row and column may be covered only in part by the page */
  g.fillStyle = lay.bg;
  g.fillRect(0, 0, c.width, c.height);
  compose(new Screen(g, k), lay, body);
  return c;
}
/* only the part with the bodies as pixels; letters, curves and arrows are drawn on top as lines */
async function under(press, D, o, L, lay, k, n, tick) {
  if (!lay.tiles.length) return { lines: true }; // stick figures: nothing to draw as pixels
  const body = await press.finish(D, o, L, lay, k, n, tick);
  if (!body) return null;
  let y1 = 0;
  for (const T of lay.tiles) y1 = Math.max(y1, T.rect[1] + T.rect[3]);
  const r = [0, 0, lay.W, Math.min(lay.H, y1 + 0.5)],
    c = document.createElement("canvas");
  c.width = Math.round(r[2] * k);
  c.height = Math.round(r[3] * k);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = lay.bg;
  g.fillRect(0, 0, c.width, c.height);
  compose(new Screen(g, k), { ...lay, over() {} }, body);
  return { cv: c, r };
}
export async function png(canvas, dpi, recipe) {
  const b = await new Promise((r) => canvas.toBlob(r, "image/png"));
  if (!b) throw new Error("This picture is too large for this device. Choose a smaller one.");
  const u = new Uint8Array(await b.arrayBuffer()),
    ph = new Uint8Array(9),
    d = new DataView(ph.buffer);
  d.setUint32(0, Math.round(dpi / 0.0254));
  d.setUint32(4, Math.round(dpi / 0.0254));
  ph[8] = 1;
  const parts = [u.subarray(0, 33)];
  if (dpi) parts.push(chunk("pHYs", ph));
  if (recipe) parts.push(chunk("iTXt", enc.encode("KineFigure\0\0\0\0\0" + recipe)));
  parts.push(u.subarray(33));
  return new Blob(parts, { type: "image/png" });
}
/* settings that were stored in a picture. Pictures saved before 0.4.8 carry the old name of this page, Marey */
export function recipeOf(buf) {
  const u = new Uint8Array(buf),
    d = new DataView(buf);
  if (u.length < 40 || d.getUint32(0) !== 0x89504e47) return null;
  let i = 8;
  while (i + 12 < u.length) {
    const n = d.getUint32(i),
      t = String.fromCharCode(...u.subarray(i + 4, i + 8));
    if (t === "iTXt") {
      const s = new TextDecoder().decode(u.subarray(i + 8, i + 8 + n));
      const m = /^(KineFigure|Marey)\0{5}/.exec(s);
      if (m) return s.slice(m[0].length);
    }
    if (t === "IEND") break;
    i += 12 + n;
  }
  return null;
}
function lzw(src) {
  let out = new Uint8Array(Math.max(1024, ((src.length * 1.45) | 0) + 64)),
    op = 0,
    buf = 0,
    bits = 0,
    size = 9,
    next = 258;
  const N = 1 << 14,
    K = new Int32Array(N).fill(-1),
    V = new Uint16Array(N),
    put = (c) => {
      buf = (buf << size) | c;
      bits += size;
      while (bits >= 8) {
        bits -= 8;
        out[op++] = (buf >>> bits) & 255;
      }
      buf &= (1 << bits) - 1;
    };
  put(256);
  let w = src[0];
  for (let i = 1; i < src.length; i++) {
    const c = src[i],
      key = (w << 8) | c;
    let h = ((key * 2654435761) >>> 18) & (N - 1),
      k;
    while ((k = K[h]) !== -1 && k !== key) h = (h + 1) & (N - 1);
    if (k === key) {
      w = V[h];
      continue;
    }
    put(w);
    K[h] = key;
    V[h] = next++;
    if (next === 512) size = 10;
    else if (next === 1024) size = 11;
    else if (next === 2048) size = 12;
    else if (next === 4094) {
      put(256);
      K.fill(-1);
      next = 258;
      size = 9;
    }
    w = c;
  }
  put(w);
  next++;
  if (next === 4094) {
    put(256);
    size = 9;
  } else if (next === 512) size = 10;
  else if (next === 1024) size = 11;
  else if (next === 2048) size = 12;
  put(257);
  if (bits) out[op++] = (buf << (8 - bits)) & 255;
  return out.slice(0, op);
}
export async function tiff(canvas, dpi, text) {
  const W = canvas.width,
    H = canvas.height,
    g = canvas.getContext("2d"),
    R = 64,
    strips = [];
  for (let y = 0; y < H; y += R) {
    const h = Math.min(R, H - y),
      p = g.getImageData(0, y, W, h).data,
      o = new Uint8Array(W * h * 3);
    for (let j = 0, q = 0, s = 0; j < h; j++) {
      let r = 0,
        gg = 0,
        b = 0;
      for (let x = 0; x < W; x++, s += 4) {
        const a = p[s],
          c = p[s + 1],
          e = p[s + 2];
        o[q++] = a - r;
        o[q++] = c - gg;
        o[q++] = e - b;
        r = a;
        gg = c;
        b = e;
      }
    }
    strips.push(lzw(o));
    if ((y / R) % 16 === 15) await new Promise((r) => setTimeout(r));
  }
  const desc = enc.encode(text.replace(/[^\x20-\x7e]/g, "?") + "\0"),
    soft = enc.encode("KineFigure\0"),
    n = strips.length,
    T = [
      [256, 4, 1, W],
      [257, 4, 1, H],
      [258, 3, 3, "bps"],
      [259, 3, 1, 5],
      [262, 3, 1, 2],
      [270, 2, desc.length, "desc"],
      [273, 4, n, "off"],
      [277, 3, 1, 3],
      [278, 4, 1, R],
      [279, 4, n, "cnt"],
      [282, 5, 1, "res"],
      [283, 5, 1, "res"],
      [284, 3, 1, 1],
      [296, 3, 1, 2],
      [305, 2, soft.length, "soft"],
      [317, 3, 1, 2],
    ],
    dir = 8,
    size = 2 + T.length * 12 + 4;
  let at = dir + size;
  const place = {},
    take = (k, l) => {
      place[k] = at;
      at += l + (l & 1);
    };
  take("bps", 6);
  take("desc", desc.length);
  take("soft", soft.length);
  take("res", 8);
  if (n > 1) {
    take("off", 4 * n);
    take("cnt", 4 * n);
  }
  const head = new Uint8Array(at),
    d = new DataView(head.buffer),
    off = [];
  let p = at;
  for (const s of strips) {
    off.push(p);
    p += s.length + (s.length & 1);
  }
  d.setUint16(0, 0x4949);
  d.setUint16(2, 42, true);
  d.setUint32(4, dir, true);
  d.setUint16(dir, T.length, true);
  T.forEach(([t, k, c, v], i) => {
    const e = dir + 2 + 12 * i;
    d.setUint16(e, t, true);
    d.setUint16(e + 2, k, true);
    d.setUint32(e + 4, c, true);
    if (typeof v === "number") k === 3 ? d.setUint16(e + 8, v, true) : d.setUint32(e + 8, v, true);
    else if (n === 1 && (v === "off" || v === "cnt")) d.setUint32(e + 8, v === "off" ? off[0] : strips[0].length, true);
    else d.setUint32(e + 8, place[v], true);
  });
  for (let i = 0; i < 3; i++) d.setUint16(place.bps + 2 * i, 8, true);
  head.set(desc, place.desc);
  head.set(soft, place.soft);
  d.setUint32(place.res, Math.round(dpi * 100), true);
  d.setUint32(place.res + 4, 100, true);
  if (n > 1)
    for (let i = 0; i < n; i++) {
      d.setUint32(place.off + 4 * i, off[i], true);
      d.setUint32(place.cnt + 4 * i, strips[i].length, true);
    }
  const parts = [head];
  for (const s of strips) {
    parts.push(s);
    if (s.length & 1) parts.push(new Uint8Array(1));
  }
  return new Blob(parts, { type: "image/tiff" });
}
/* mm: how wide the picture is on paper */
export async function pdf(press, D, o, L, lay, mm, dpi, n, font, title, desc, tick) {
  const z = mm / lay.W,
    u = await under(press, D, o, L, lay, (dpi / 25.4) * z, n, tick);
  if (!u) return null;
  const m = new Screen(document.createElement("canvas").getContext("2d"), 20),
    p = new Pdf(m, lay.W * z, lay.H * z);
  compose(new Zoom(p, z), lay, null, u.lines ? null : u);
  return p.done(font, title, desc);
}
export async function svg(press, D, o, L, lay, mm, dpi, n, title, desc, tick) {
  const z = mm / lay.W,
    u = await under(press, D, o, L, lay, (dpi / 25.4) * z, n, tick);
  if (!u) return null;
  const m = new Screen(document.createElement("canvas").getContext("2d"), 20),
    p = new Svg(m);
  compose(new Zoom(p, z), lay, null, u.lines ? null : u);
  return new Blob([p.done(lay.W * z, lay.H * z, title, desc)], { type: "image/svg+xml" });
}
/* a film: every frame is developed on its own, so nothing is dropped on a slow computer */
export async function mp4(press, D, o, L, { w, h, fps, slow, repeat, n, tick }) {
  w -= w % 2;
  h -= h % 2;
  const [a, b] = D.range,
    F = Math.max(2, Math.round((b - a) * slow * fps)),
    q = { ...o, names: false, moving: true },
    k = w / film(D, q, L, a).W;
  if (typeof VideoEncoder === "undefined")
    throw new Error("This browser cannot make films. Use a current Chrome, Edge, Safari or Firefox.");
  const rate = Math.round(w * h * fps * 0.16),
    tries = [
      ["avc", "avc1.640033"],
      ["avc", "avc1.640028"],
      ["avc", "avc1.4d0028"],
      ["avc", "avc1.42e01f"],
      ["hevc", "hvc1.1.6.L123.b0"],
      ["vp9", "vp09.00.50.08"],
      ["av1", "av01.0.09M.08"],
    ];
  let pick = null;
  for (const [c, s] of tries) {
    try {
      const r = await VideoEncoder.isConfigSupported({ codec: s, width: w, height: h, bitrate: rate, framerate: fps });
      if (r.supported) {
        pick = [c, s];
        break;
      }
    } catch {}
  }
  if (!pick) throw new Error("This browser cannot make a film of this size. Choose a smaller one.");
  const { Muxer, ArrayBufferTarget } = await import("./lib/mp4-muxer.js"),
    target = new ArrayBufferTarget(),
    mux = new Muxer({ target, video: { codec: pick[0], width: w, height: h, frameRate: fps }, fastStart: "in-memory" });
  /* one round is drawn and encoded; further rounds are the same encoded pictures at later times */
  const kept = [];
  let bad = null;
  const E = new VideoEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      kept.push([data, chunk.type, chunk.timestamp, chunk.duration ?? Math.round(1e6 / fps)]);
      mux.addVideoChunkRaw(...kept[kept.length - 1], meta);
    },
    error: (e) => (bad = e),
  });
  E.configure({
    codec: pick[1],
    width: w,
    height: h,
    bitrate: rate,
    framerate: fps,
    ...(pick[0] === "avc" ? { avc: { format: "avc" } } : {}),
  });
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { alpha: false });
  for (let f = 0; f < F; f++) {
    const lay = film(D, q, L, a + ((b - a) * f) / F),
      body = await press.finish(D, q, L, lay, k, n);
    compose(new Screen(g, k), lay, body);
    const v = new VideoFrame(c, { timestamp: Math.round((f * 1e6) / fps), duration: Math.round(1e6 / fps) });
    /* a full picture every half second: some encoders leave specks where something dark has passed over an even ground */
    E.encode(v, { keyFrame: f % Math.max(1, Math.round(fps / 2)) === 0 });
    v.close();
    while (E.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 4));
    if (bad) throw bad;
    if (tick && (await tick((f + 1) / F, c)) === false) {
      E.close();
      return null;
    }
  }
  await E.flush();
  if (bad) throw bad;
  for (let r = 1; r < repeat; r++)
    for (const [data, type, t, d] of kept) mux.addVideoChunkRaw(data, type, t + Math.round((r * F * 1e6) / fps), d);
  mux.finalize();
  return new Blob([target.buffer], { type: "video/mp4" });
}

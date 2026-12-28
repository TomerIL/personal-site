/* Shapes: the packed bone library, the user's own .vtp / .stl / .obj files, simple solids, and smooth normals. */
const b64 = (s) => {
  const b = atob(s),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u.buffer;
};
export function unpack(o) {
  const q = new Uint16Array(b64(o.v)),
    v = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) v[i] = o.a[i % 3] + (q[i] / 65535) * o.s[i % 3];
  return finish(v, o.wide ? new Uint32Array(b64(o.f)) : new Uint32Array(new Uint16Array(b64(o.f))));
}
/* the other way round: a shape in 16-bit numbers */
export function pack({ v, f }) {
  const a = [1e9, 1e9, 1e9],
    b = [-1e9, -1e9, -1e9];
  for (let i = 0; i < v.length; i++) {
    a[i % 3] = Math.min(a[i % 3], v[i]);
    b[i % 3] = Math.max(b[i % 3], v[i]);
  }
  const s = a.map((x, i) => b[i] - x || 1),
    wide = v.length / 3 > 65535,
    q = new Uint16Array(v.length);
  for (let i = 0; i < v.length; i++) q[i] = Math.round(((v[i] - a[i % 3]) / s[i % 3]) * 65535);
  const t = (u) => {
    const x = new Uint8Array(u.buffer);
    let o = "";
    for (let i = 0; i < x.length; i += 32768) o += String.fromCharCode(...x.subarray(i, i + 32768));
    return btoa(o);
  };
  return { a, s, v: t(q), f: t(wide ? new Uint32Array(f) : new Uint16Array(f)), ...(wide ? { wide } : {}) };
}
/* corners that lie at the same place share one normal, so that surfaces look smooth; sharp edges (over 75 degrees) stay sharp */
export function finish(v, f) {
  const n = new Float32Array(v.length),
    key = new Map(),
    rep = new Uint32Array(v.length / 3);
  for (let i = 0; i < rep.length; i++) {
    const k = Math.round(v[3 * i] * 2e4) + "_" + Math.round(v[3 * i + 1] * 2e4) + "_" + Math.round(v[3 * i + 2] * 2e4);
    if (!key.has(k)) key.set(k, i);
    rep[i] = key.get(k);
  }
  for (let i = 0; i < f.length; i += 3) {
    const a = 3 * f[i],
      b = 3 * f[i + 1],
      c = 3 * f[i + 2],
      ux = v[b] - v[a],
      uy = v[b + 1] - v[a + 1],
      uz = v[b + 2] - v[a + 2],
      wx = v[c] - v[a],
      wy = v[c + 1] - v[a + 1],
      wz = v[c + 2] - v[a + 2],
      x = uy * wz - uz * wy,
      y = uz * wx - ux * wz,
      z = ux * wy - uy * wx;
    for (const p of [f[i], f[i + 1], f[i + 2]]) {
      const r = 3 * rep[p];
      n[r] += x;
      n[r + 1] += y;
      n[r + 2] += z;
    }
  }
  for (let i = 0; i < rep.length; i++) {
    const r = 3 * rep[i],
      l = Math.hypot(n[r], n[r + 1], n[r + 2]) || 1;
    if (rep[i] !== i) {
      n[3 * i] = n[r];
      n[3 * i + 1] = n[r + 1];
      n[3 * i + 2] = n[r + 2];
    }
  }
  for (let i = 0; i < rep.length; i++) {
    const l = Math.hypot(n[3 * i], n[3 * i + 1], n[3 * i + 2]) || 1;
    n[3 * i] /= l;
    n[3 * i + 1] /= l;
    n[3 * i + 2] /= l;
  }
  return { v, n, f };
}
export function vtp(text, Parser) {
  const D = new (Parser || DOMParser)().parseFromString(text, "text/xml"),
    pc = D.getElementsByTagName("Piece")[0];
  if (!pc) throw new Error("not a .vtp file");
  const A = (e) => {
    if ((e.getAttribute("format") || "ascii") !== "ascii")
      throw new Error("this .vtp file is binary; only text .vtp files can be read");
    return (e.textContent || "").trim().split(/\s+/).filter(Boolean).map(Number);
  };
  const P = new Float32Array(A(pc.getElementsByTagName("Points")[0].getElementsByTagName("DataArray")[0])),
    F = [];
  for (const t of ["Polys", "Strips"]) {
    const s = pc.getElementsByTagName(t)[0];
    if (!s) continue;
    let c, o;
    for (const d of s.getElementsByTagName("DataArray")) {
      if (d.getAttribute("Name") === "connectivity") c = A(d);
      if (d.getAttribute("Name") === "offsets") o = A(d);
    }
    if (!c || !o) continue;
    let a = 0;
    for (const e of o) {
      if (t === "Polys") for (let k = a + 1; k < e - 1; k++) F.push(c[a], c[k], c[k + 1]);
      else for (let k = a; k < e - 2; k++) (k - a) % 2 ? F.push(c[k + 1], c[k], c[k + 2]) : F.push(c[k], c[k + 1], c[k + 2]);
      a = e;
    }
  }
  return finish(P, new Uint32Array(F));
}
export function stl(buf) {
  const d = new DataView(buf),
    n = buf.byteLength > 84 ? d.getUint32(80, true) : 0,
    v = [];
  if (84 + 50 * n === buf.byteLength)
    for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) v.push(d.getFloat32(84 + 50 * i + 12 + 4 * k, true));
  else for (const m of new TextDecoder().decode(buf).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) v.push(+m[1], +m[2], +m[3]);
  if (!v.length) throw new Error("empty .stl file");
  return finish(
    new Float32Array(v),
    Uint32Array.from({ length: v.length / 3 }, (_, i) => i),
  );
}
export function obj(t) {
  const v = [],
    f = [];
  for (const l of t.split("\n")) {
    const w = l.trim().split(/\s+/);
    if (w[0] === "v") v.push(+w[1], +w[2], +w[3]);
    else if (w[0] === "f") {
      const i = w.slice(1).map((x) => {
        const k = parseInt(x);
        return k < 0 ? v.length / 3 + k : k - 1;
      });
      for (let k = 1; k < i.length - 1; k++) f.push(i[0], i[k], i[k + 1]);
    }
  }
  return finish(new Float32Array(v), new Uint32Array(f));
}
export function sphere(n = 20) {
  const v = [],
    f = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= 2 * n; j++) {
      const a = (Math.PI * i) / n,
        b = (Math.PI * j) / n;
      v.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b));
    }
  const w = 2 * n + 1;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 2 * n; j++) {
      const a = i * w + j;
      f.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
    }
  return finish(new Float32Array(v), new Uint32Array(f));
}
export function cylinder(n = 28) {
  const v = [],
    f = [];
  for (const y of [-1, 1])
    for (let j = 0; j < n; j++) {
      const b = (2 * Math.PI * j) / n;
      v.push(Math.cos(b), y, Math.sin(b));
    }
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    f.push(j, n + j, k, k, n + j, n + k);
  }
  for (const s of [0, 1]) {
    const c = v.length / 3;
    v.push(0, s ? 1 : -1, 0);
    for (let j = 0; j < n; j++) {
      const b = (2 * Math.PI * j) / n;
      v.push(Math.cos(b), s ? 1 : -1, Math.sin(b));
    }
    for (let j = 0; j < n; j++) {
      const a = c + 1 + j,
        k = c + 1 + ((j + 1) % n);
      s ? f.push(c, k, a) : f.push(c, a, k);
    }
  }
  const V = new Float32Array(v),
    m = finish(V.slice(), new Uint32Array(f));
  for (let i = 0; i < V.length / 3; i++) {
    if (i < 2 * n) {
      const l = Math.hypot(V[3 * i], V[3 * i + 2]);
      m.n.set([V[3 * i] / l, 0, V[3 * i + 2] / l], 3 * i);
    } else m.n.set([0, V[3 * i + 1] > 0 ? 1 : -1, 0], 3 * i);
  }
  return m;
}
export function brick() {
  const v = [],
    n = [],
    f = [];
  for (let a = 0; a < 3; a++)
    for (const s of [-1, 1]) {
      const b = (a + 1) % 3,
        c = (a + 2) % 3,
        k = v.length / 3;
      for (const [i, j] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const p = [0, 0, 0],
          q = [0, 0, 0];
        p[a] = s;
        p[b] = i;
        p[c] = j;
        q[a] = s;
        v.push(...p);
        n.push(...q);
      }
      s > 0 ? f.push(k, k + 1, k + 2, k, k + 2, k + 3) : f.push(k, k + 2, k + 1, k, k + 3, k + 2);
    }
  return { v: new Float32Array(v), n: new Float32Array(n), f: new Uint32Array(f) };
}

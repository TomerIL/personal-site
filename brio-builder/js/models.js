/* Draws every piece as a 3D model, from the same sizes that the builds use. Needs three.js r128, parts.js. */
(function (root) {
  const { PARTS, COLORS, BUCKET, PANEL, GEAR_HOLES, DISC_HOLES, HOOK, U, quat, bendy } = root.KIT, T = root.THREE, PI = Math.PI;
  const lin = h => new T.Color(h).convertSRGBToLinear();

  /* ---- materials ---- */
  function sheet(base, paint, rx, ry) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 512, 256);
    let r = 7; paint(g, () => (r = (r * 16807) % 2147483647) / 2147483647);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / rx, 1 / ry); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  const wave = (g, y, a, k, w, c) => { g.strokeStyle = c; g.lineWidth = w; for (const o of [-256, 0, 256]) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + o + Math.sin(x / 512 * 2 * PI + k) * a); g.stroke(); } };
  /* strips: beech, pale and pinkish with short dark flecks along the grain */
  const beech = () => sheet(COLORS.wood, (g, rnd) => {
    for (let i = 0; i < 46; i++) wave(g, rnd() * 256, 2 + rnd() * 4, i, 3 + rnd() * 9, rnd() < .5 ? `rgba(200,150,115,${.05 + rnd() * .1})` : `rgba(255,240,225,${.08 + rnd() * .14})`);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(125,82,58,${.1 + rnd() * .22})`; g.fillRect(rnd() * 512, rnd() * 256, 4 + rnd() * 13, .5 + rnd() * .6); }
  }, 150, 75);
  /* blocks: the same beech, a little deeper in colour, with fine lines along the grain */
  const block = () => sheet(COLORS.pine, (g, rnd) => {
    for (let i = 0; i < 44; i++) wave(g, rnd() * 256, 2 + rnd() * 3, i, 3 + rnd() * 14, rnd() < .55 ? `rgba(178,116,80,${.04 + rnd() * .09})` : `rgba(255,230,204,${.05 + rnd() * .1})`);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(126,76,48,${.08 + rnd() * .2})`; g.fillRect(rnd() * 512, rnd() * 256, 3 + rnd() * 9, .6 + rnd() * .6); }
  }, 130, 65);
  /* sawn ends: the yearly rings show as lines */
  const ends = () => sheet('#cba888', (g, rnd) => {
    let y = 0; while (y < 250) { const w = 1.4 + rnd() * 2, d = 12 + rnd() * 16; for (let k = 0; k < 5; k++) wave(g, y - k * 1.6, 6, .6, 2, `rgba(140,90,66,${.12 - k * .02})`); wave(g, y, 6, .6, w, `rgba(120,76,56,${.34 + rnd() * .16})`); y += d; }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(110,70,52,${.05 + rnd() * .12})`; g.fillRect(rnd() * 512, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2); }
  }, 62, 31);
  const M = {};
  /* pale: the washed-out version for pieces that were added in earlier steps */
  function mat(name, pale) {
    if (pale) { const k = name + '~'; if (M[k]) return M[k]; const m = mat(name).clone(); m.color.multiplyScalar(.5); m.emissive = new T.Color(.92, .9, .86); m.emissiveIntensity = .4; m.envMapIntensity = .2; return M[k] = m; }
    if (M[name]) return M[name];
    if (name === 'wood') return M.wood = new T.MeshStandardMaterial({ map: beech(), roughness: .72, envMapIntensity: .55 });
    if (name === 'pine') return M.pine = new T.MeshStandardMaterial({ map: block(), roughness: .74, envMapIntensity: .55, shadowSide: T.DoubleSide });
    if (name === 'grain') return M.grain = new T.MeshStandardMaterial({ map: ends(), roughness: .85, envMapIntensity: .45, shadowSide: T.DoubleSide });
    if (name === 'bore') return M.bore = new T.MeshStandardMaterial({ color: lin('#a67c58'), roughness: 1, envMapIntensity: .2 });
    if (name === 'hole') return M.hole = new T.MeshStandardMaterial({ color: lin('#6b4520'), roughness: 1, envMapIntensity: .2 });
    if (name === 'slot') return M.slot = new T.MeshStandardMaterial({ color: lin('#33363b'), roughness: 1, envMapIntensity: .2 });
    if (name === 'rubber') return M.rubber = new T.MeshStandardMaterial({ color: lin('#1f2124'), roughness: .85, envMapIntensity: .5 });
    if (name === 'amber') return M.amber = new T.MeshStandardMaterial({ color: lin('#ff8a1a'), roughness: .6, envMapIntensity: .4, emissive: lin('#ff6a00'), emissiveIntensity: .5 });
    if (name === 'hollow') return M.hollow = new T.MeshStandardMaterial({ color: lin('#0c0d0f'), roughness: 1, envMapIntensity: .1 });
    if (name === 'redin') return M.redin = new T.MeshStandardMaterial({ color: lin('#a3121b'), roughness: .8, envMapIntensity: .25 });
    if (name === 'dim') return M.dim = new T.MeshStandardMaterial({ color: lin('#d5d8d6'), roughness: .5, envMapIntensity: .5 });   /* sunk white surfaces */
    if (name === 'jet') return M.jet = new T.MeshStandardMaterial({ color: lin('#101113'), roughness: .24, envMapIntensity: .55 });
    if (name === 'pink') return M.pink = new T.MeshStandardMaterial({ color: lin(COLORS.pink), roughness: .1, envMapIntensity: .8, transparent: true, opacity: .5, depthWrite: false });
    if (name === 'berry') return M.berry = new T.MeshStandardMaterial({ color: lin('#5e0843'), roughness: .3, envMapIntensity: .5, transparent: true, opacity: .88, depthWrite: false });
    if (name === 'rib') return M.rib = new T.MeshStandardMaterial({ color: lin('#6d1456'), roughness: .3, transparent: true, opacity: .38, depthWrite: false });
    const matt = { dark: .62, grey: .55, blue: .45 }[name];   /* the pins, rods and bolts are duller than the glossy parts */
    return M[name] = new T.MeshStandardMaterial({ color: lin(COLORS[name] || name), roughness: matt || .36, envMapIntensity: matt ? .5 : .7 });
  }

  /* ---- shape helpers ---- */
  const hole = (s, x, y, r = 5) => { const p = new T.Path(); p.absarc(x, y, r, 0, 2 * PI, true); s.holes.push(p); };
  const plank = L => { const s = new T.Shape(), rx = 12.6, ry = 14.55, x = 13.75 - rx; s.absellipse(L + x, 0, rx, ry, -PI / 2, PI / 2, false, 0); s.absellipse(-x, 0, rx, ry, PI / 2, PI * 1.5, false, 0); return s; };   /* measured: 29 wide, the end 13.75 from the last hole */
  const stadium = (L, r) => { const s = new T.Shape(); s.absarc(L, 0, r, -PI / 2, PI / 2, false); s.absarc(0, 0, r, PI / 2, PI * 1.5, false); return s; };
  const circle = r => { const s = new T.Shape(); s.absarc(0, 0, r, 0, 2 * PI, false); return s; };
  const poly = P => new T.Shape(P.map(p => new T.Vector2(p[0], p[1])));
  const rect = (x0, y0, x1, y1, r) => { const s = new T.Shape(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -PI / 2, 0, false); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, PI / 2, false); s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, PI / 2, PI, false); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, PI, PI * 1.5, false); return s; };
  const ext = (s, z0, z1, b = .8, seg = 20) => { const g = new T.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: seg }); g.translate(0, 0, z0 + b); return g; };
  const lathe = (P, seg = 32) => { const g = new T.LatheGeometry(P.map(p => new T.Vector2(p[0], p[1])), seg); g.rotateX(PI / 2); return g; }; /* [radius, z] */
  const box = (x, y, z, w, h, d) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
  const pipe = (z0, z1, R, r) => { const s = circle(R); hole(s, 0, 0, r); return ext(s, z0, z1, .6, 24); };
  const hex = (f, bore) => { const s = poly([0, 1, 2, 3, 4, 5].map(i => [f / Math.sqrt(3) * Math.cos(i * PI / 3 + PI / 6), f / Math.sqrt(3) * Math.sin(i * PI / 3 + PI / 6)])); if (bore) hole(s, 0, 0, bore); return s; };
  const thread = (z0, z1, R = 4.7) => { const P = [[0, z0], [R - 1, z0]]; for (let z = z0 + .6; z < z1 - 1; z += 2.4) P.push([R - .8, z], [R, z + .9], [R, z + 1.4]); P.push([R - 1, z1], [0, z1]); return lathe(P, 20); };
  function merge(list) {
    let n = 0; list = list.map(g => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return q; });
    const out = new T.BufferGeometry();
    for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * w); let o = 0; for (const g of list) { if (g.attributes[k]) a.set(g.attributes[k].array, o); o += g.attributes.position.count * w; } out.setAttribute(k, new T.BufferAttribute(a, w)); }
    return out;
  }
  /* A turned solid from a closed outline of [radius, z]; `slits` are angles where a slit of width w is cut lengthwise. Edges sharper than 35 degrees stay sharp. */
  function turned(P, slits, w, seg) {
    seg = seg || 36; w = (w || 0) / 2; const n = P.length, pos = [], nor = [], N = [];
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); }
    let A = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const flip = A < 0 ? -1 : 1;
    const soft = (i, j) => { const a = N[i], b = N[j], d = a[0] * b[0] + a[1] * b[1]; if (d < .82) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const arcs = slits && slits.length ? slits.slice().sort((a, b) => a - b).map((a, i, S) => [a, i + 1 < S.length ? S[i + 1] : S[0] + 2 * PI, true]) : [[0, 2 * PI, false]];
    const push = (q, m) => { pos.push(q[0], q[1], q[2]); nor.push(m[0], m[1], m[2]); };
    for (const [a0, a1, cut] of arcs) {
      const m = Math.max(3, Math.round(seg * (a1 - a0) / (2 * PI))), at = (r, k) => { const e = cut ? Math.asin(Math.min(1, w / Math.max(r, w + .01))) : 0; return a0 + e + (a1 - a0 - 2 * e) * k / m; };
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[(i + 1) % n], na = soft(i, (i + n - 1) % n), nb = soft(i, (i + 1) % n); if (a[0] < .01 && b[0] < .01) continue;
        for (let k = 0; k < m; k++) {
          const V = (p, q, kk) => { const t = at(p[0], kk); return [[p[0] * Math.cos(t), p[0] * Math.sin(t), p[1]], [q[0] * flip * Math.cos(t), q[0] * flip * Math.sin(t), q[1] * flip]]; };
          const p00 = V(a, na, k), p01 = V(a, na, k + 1), p10 = V(b, nb, k), p11 = V(b, nb, k + 1), F = flip > 0 ? [p00, p01, p11, p00, p11, p10] : [p00, p11, p01, p00, p10, p11];
          F.forEach(f => push(...f));
        }
      }
      if (cut) for (const [a, sg] of [[a0, 1], [a1, -1]]) {      /* the two walls of the slit */
        const c = Math.cos(a), d = Math.sin(a), Q = P.map(p => new T.Vector2(Math.sqrt(Math.max(0, p[0] * p[0] - w * w)), p[1])), nn = [d * sg, -c * sg, 0];
        for (const f of T.ShapeUtils.triangulateShape(Q, [])) { const v = f.map(i => [Q[i].x * c - sg * w * d, Q[i].x * d + sg * w * c, Q[i].y]); const u = new T.Vector3(...v[1]).sub(new T.Vector3(...v[0])).cross(new T.Vector3(...v[2]).sub(new T.Vector3(...v[0]))); (u.x * nn[0] + u.y * nn[1] > 0 ? v : [v[0], v[2], v[1]]).forEach(q => push(q, nn)); }
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
  }
  /* A straight solid from a closed outline of [x, y]; curves are shaded round, edges sharper than 35 degrees stay sharp. */
  function prism(P, z0, z1) {
    const n = P.length, pos = [], nor = []; let A = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) P = P.slice().reverse();
    const N = P.map((a, i) => { const b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; });
    const soft = (i, j) => { const a = N[i], b = N[j]; if (a[0] * b[0] + a[1] * b[1] < .82) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const push = (p, z, m) => { pos.push(p[0], p[1], z); nor.push(m[0], m[1], m[2] || 0); };
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], na = soft(i, (i + n - 1) % n), nb = soft(i, (i + 1) % n); push(a, z0, na); push(b, z0, nb); push(b, z1, nb); push(a, z0, na); push(b, z1, nb); push(a, z1, na); }
    const Q = P.map(p => new T.Vector2(p[0], p[1])); for (const f of T.ShapeUtils.triangulateShape(Q, [])) { const v = f.map(i => P[i]), c = (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[1][1] - v[0][1]) * (v[2][0] - v[0][0]) > 0 ? v : [v[0], v[2], v[1]]; c.forEach(p => push(p, z1, [0, 0, 1])); [c[0], c[2], c[1]].forEach(p => push(p, z0, [0, 0, -1])); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
  }
  /* Skin around a closed outline (counter-clockwise): prof = steps of [inset, z, lean]; lean 0 = upright wall, 90 = looks along +z, -90 = along -z. inside: the skin looks inwards. */
  function skin(P, prof, inside) {
    const n = P.length, N = P.map((a, i) => { const b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }), V = P.map((_, i) => { const a = N[(i + n - 1) % n], b = N[i], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }), k = inside ? -1 : 1, pos = [], nor = [];
    const at = (i, q) => [P[i][0] - V[i][0] * q[0] * k, P[i][1] - V[i][1] * q[0] * k, q[1]], nm = (i, q) => { const c = Math.cos(q[2] * PI / 180), d = Math.sin(q[2] * PI / 180); return [V[i][0] * c * k, V[i][1] * c * k, d]; };
    for (let j = 0; j + 1 < prof.length; j++) { const a = prof[j], b = prof[j + 1]; for (let i = 0; i < n; i++) { const m = (i + 1) % n, q = [[i, a], [m, a], [m, b], [i, a], [m, b], [i, b]]; if ((a[1] > b[1] || a[1] === b[1] && a[2] > 0) !== !!inside) q.reverse(); q.forEach(e => { pos.push(...at(...e)); nor.push(...nm(...e)); }); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.edge = q => P.map((_, i) => at(i, q)); return g;
  }
  /* flat lid at height z, looking up (1) or down (-1) */
  function lid(P, holes, z, up) {
    const v = q => new T.Vector2(q[0], q[1]), A = P.map(v), B = holes.map(h => h.map(v)); if (T.ShapeUtils.isClockWise(A)) A.reverse(); B.forEach(h => { if (!T.ShapeUtils.isClockWise(h)) h.reverse(); });
    const all = A.concat(...B), pos = [], nor = [], uv = []; for (const f of T.ShapeUtils.triangulateShape(A, B)) { const t = f.map(i => all[i]), c = (t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[1].y - t[0].y) * (t[2].x - t[0].x); (c * up > 0 ? t : [t[0], t[2], t[1]]).forEach(q => { pos.push(q.x, q.y, z); nor.push(0, 0, up); uv.push(q.x, q.y); }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
  }
  /* rows of points {p, n, t}; neighbouring rows are joined by a band that looks along the normals */
  function band(rows) {
    const pos = [], nor = [], uv = [], add = q => { pos.push(...q.p); nor.push(...q.n); uv.push(...(q.t || [0, 0])); };
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < rows[j].length; i++) {
      const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i + 1], d = rows[j + 1][i], u = [0, 1, 2].map(k => c.p[k] - a.p[k]), v = [0, 1, 2].map(k => d.p[k] - b.p[k]), w = (u[1] * v[2] - u[2] * v[1]) * a.n[0] + (u[2] * v[0] - u[0] * v[2]) * a.n[1] + (u[0] * v[1] - u[1] * v[0]) * a.n[2];
      (w > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]).forEach(add);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
  }
  /* wall of a drilled hole: middle c, the plane of the face e1 e2, drilled along n; from the face (h along n) down to lim(cos, sin), where it meets the hole that crosses it */
  const HOLE = 5.3, bore = (c, e1, e2, n, h, lim) => {
    const A = [], B = []; for (let i = 0; i <= 24; i++) { const u = Math.cos(i * PI / 12), v = Math.sin(i * PI / 12), l = lim(u, v), at = w => ({ p: [0, 1, 2].map(k => c[k] + HOLE * (u * e1[k] + v * e2[k]) + w * n[k]), n: [0, 1, 2].map(k => -u * e1[k] - v * e2[k]), t: [w, i * 1.4] }); A.push(at(h)); B.push(at(l)); }
    return band([A, B]);
  };
  /* turn every triangle so that it looks along its normals */
  function faceOut(g) {
    const P = g.attributes.position, N = g.attributes.normal, V = i => new T.Vector3().fromBufferAttribute(P, i);
    for (let i = 0; i < P.count; i += 3) { const a = V(i), w = V(i + 1).sub(a).cross(V(i + 2).sub(a)); if (w.dot(new T.Vector3().fromBufferAttribute(N, i)) < 0) for (const k in g.attributes) { const A = g.attributes[k], s = A.itemSize; for (let j = 0; j < s; j++) { const x = A.array[(i + 1) * s + j]; A.array[(i + 1) * s + j] = A.array[(i + 2) * s + j]; A.array[(i + 2) * s + j] = x; } } }
    return g;
  }
  /* a flat sheet P with holes H, laid onto a surface by f(u, v) = {p, n} */
  const bend = (P, H, f) => { const g = lid(P, H, 0, 1), q = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < q.count; i++) { const s = f(q.getX(i), q.getY(i)); q.setXYZ(i, ...s.p); n.setXYZ(i, ...s.n); } return faceOut(g); };
  const ringAt = (x, y, r = HOLE) => { const c = []; for (let i = 0; i < 24; i++) c.push([x + r * Math.cos(i * PI / 12), y + r * Math.sin(i * PI / 12)]); return c; };
  /* A wooden box with the grain along x: long edges rounded, sawn ends sharp. Z, Y, X: where holes go into the wide faces, the long sides and the ends. */
  function plankBox(x0, x1, W, D, r, Z, Y, X) {
    const y = W / 2, z = D / 2, face = (a, b, H) => [[[x0, -b + r], [x1, -b + r], [x1, b - r], [x0, b - r]], H], L = [], E = [];
    for (const q of [1, -1]) {
      L.push(lid(...face(z, y, Z.map(h => ringAt(h[0], h[1]))), q * z, q)); const s = lid(...face(y, z, Y.map(h => ringAt(h, 0))), y, 1); s.rotateX(-q * PI / 2); L.push(s);
      const O = []; for (const [a, b, t] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 4; i++) O.push([a * (y - r) + r * Math.cos((t + i / 4) * PI / 2), b * (z - r) + r * Math.sin((t + i / 4) * PI / 2)]);
      const e = lid(O, X.map(h => ringAt(h, 0)), 0, 1); e.applyMatrix4(new T.Matrix4().set(0, 0, q, q > 0 ? x1 : x0, q, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)); E.push(e);
      for (const k of [1, -1]) { const R = [0, 1, 2, 3, 4].map(i => { const a = i * PI / 8, c = Math.cos(a), d = Math.sin(a), y1 = k * (y - r + r * c), z1 = q * (z - r + r * d); return [x0, x1].map(x => ({ p: [x, y1, z1], n: [0, k * c, q * d], t: [x, y1 + z1] })); }); L.push(band(R)); }
    }
    return [merge(L), merge(E)];
  }
  /* a real screw thread (one spiral), 2.5 mm per turn, with rounded ends */
  function screw(z0, z1, dome, R = 4.5, pitch = 2.5) {
    const S = 20, per = 6, n = Math.round((z1 - z0) / pitch * per), pos = [], idx = [], prof = f => { f -= Math.floor(f); return .5 + .5 * Math.cos(2 * PI * f); };
    for (let i = 0; i <= n; i++) for (let k = 0; k <= S; k++) {
      const z = z0 + (z1 - z0) * i / n, a = 2 * PI * k / S; let r = R - 1.15 + 1.15 * Math.pow(prof((z - z0) / pitch - k / S), .75); const e = Math.min(dome ? z - z0 : 9, z1 - z); if (e < 2) r = Math.min(r, R - 1.7 + .85 * e);
      pos.push(r * Math.cos(a), r * Math.sin(a), z);
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) + k, b = a + S + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    /* close the seam's shading */ const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (S + 1), b = a + S, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z); for (const q of [a, b]) N.setXYZ(q, x / l, y / l, z / l); }
    const L = [g]; for (const z of dome ? [z0, z1] : [z1]) { const c = new T.CircleGeometry(R - 1.65, S); if (z === z0) c.rotateX(PI); c.translate(0, 0, z); L.push(c); } return merge(L);
  }
  const curveTube = (pts, r, seg = 40) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, 12);

  /* ---- one entry per kind: a list of [material, geometry] ---- */
  const dot = (L, x, y, z, rx, ry) => { const g = new T.CircleGeometry(5, 20); g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); L.push(g); };
  function blockHoles(n) {
    const L = []; for (let i = 0; i < n; i++) { dot(L, i * U, 16.06, 0, -PI / 2, 0); dot(L, i * U, -16.06, 0, PI / 2, 0); }
    dot(L, -16.06, 0, 0, 0, -PI / 2); dot(L, (n - 1) * U + 16.06, 0, 0, 0, PI / 2); return merge(L);
  }
  /* thin lining for a hole of radius r along z, so that its inside can have another colour; floor: closed at z0 */
  const sleeve = (r, z0, z1, floor) => { const P = [], Q = [], R = r - .04; for (let i = 0; i <= 32; i++) { const t = i * PI / 16, n = [-Math.cos(t), -Math.sin(t), 0]; P.push({ p: [-n[0] * R, -n[1] * R, z0], n }); Q.push({ p: [-n[0] * R, -n[1] * R, z1], n }); } const L = [band([P, Q])]; if (floor) { const c = new T.CircleGeometry(R, 28); c.translate(0, 0, z0); L.push(c); } return merge(L); };
  const move = (g, x, y, z) => { g.translate(x, y, z || 0); return g; };
  /* a bar with round eyes at both ends and a slimmer middle */
  const barbell = (L, r, w) => { const s = new T.Shape(), a = Math.asin(w / r); s.absarc(L, 0, r, -PI + a, PI - a, false); s.absarc(0, 0, r, a, 2 * PI - a, false); return s; };
  /* Gears, measured from photos. Half a tooth from the middle of the gap to the tip: [distance from the axle, sideways], outside and inside of the thin wall. */
  const GEAR = {
    27: { out: [[43.18, -4.1], [43.45, -3.42], [44.05, -3.02], [44.8, -2.88], [47.4, -2.6], [48.7, -2.32], [50.2, -1.8], [50.8, -1.45], [51, -1.05]], inn: [[41.6, -3.3], [42.1, -2.1], [43, -1.62], [46.6, -1.32], [47.4, -1.12], [48.1, -1.36], [49, -1.36], [49.65, -.8]], web: 42.2, holes: GEAR_HOLES, hub: 9.1, sink: 0, wall: 8.7, post: [46.4, -2.72] },
    9: { out: [[10.7, -3.1], [11.35, -2.5], [12.3, -2.28], [15.5, -2.15], [17, -2.05], [18.2, -1.85], [18.85, -1.5], [19.1, -1.05]], inn: [[9.1, -2.6], [10.1, -1.45], [11, -1.15], [14.9, -1], [15.5, -1.15], [16.1, -1.35], [17, -1.35], [17.75, -.7]], web: 9.6, holes: [[0, 0]], hub: 9.2, sink: .2, wall: 8.6, post: [13.6, -2.23] }
  };
  const teeth = (z, half) => { const P = []; for (let k = 0; k < z; k++) { const a = k * 2 * PI / z, c = Math.cos(a), d = Math.sin(a), put = (x, y) => P.push([x * c - y * d, x * d + y * c]); half.forEach(p => put(p[0], p[1])); half.slice().reverse().forEach(p => put(p[0], -p[1])); } return P; };
  /* smooth shading: faces that meet at a small angle share their normal */
  const soft = (g, deg) => { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, n = P.count, F = [], V = {}, key = i => Math.round(P.getX(i) * 50) + ',' + Math.round(P.getY(i) * 50) + ',' + Math.round(P.getZ(i) * 50), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), lim = Math.cos(deg * PI / 180); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); const m = b.clone().cross(c); F.push(m); for (let j = 0; j < 3; j++) (V[key(i + j)] = V[key(i + j)] || []).push(i / 3); } const N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const f = F[Math.floor(i / 3)], u = f.clone().normalize(), s = new T.Vector3(); V[key(i)].forEach(k => { if (F[k].lengthSq() && F[k].clone().normalize().dot(u) > lim) s.add(F[k]); }); s.normalize(); N.set([s.x, s.y, s.z], i * 3); } q.setAttribute('normal', new T.BufferAttribute(N, 3)); return q; };
  const make = {
    strip(p) { const L = (p.h - 1) * U, s = p.waist ? barbell(L, p.r, p.waist) : p.c ? stadium(L, p.r) : plank(L), t = (p.t || 5) / 2; for (let i = 0; i < p.h; i++) hole(s, i * U, 0); return [[p.c || 'wood', ext(s, -t, t)]]; },
    block(p) {
      /* holes from three sides that meet in the middle of every unit; the ones from the ends stop at the first crossing */
      const n = p.h, x1 = (n - 1) * U + p.over, y = p.w / 2, z = p.d / 2, R = HOLE, C = []; for (let i = 0; i < n; i++) C.push(i * U);
      const [L, E] = plankBox(-p.over, x1, p.w, p.d, 1.2, C.map(x => [x, 0]), C, [0]), B = [];
      C.forEach((x, i) => { const side = u => i === 0 && u < 0 || i === n - 1 && u > 0 ? Math.abs(u) : 0, lim = (u, v) => R * Math.max(Math.abs(v), side(u)); for (const q of [1, -1]) B.push(bore([x, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, q], z, lim), bore([x, 0, 0], [1, 0, 0], [0, 0, 1], [0, q, 0], y, lim)); });
      const end = (u, v) => R * Math.max(Math.abs(u), Math.abs(v)); B.push(bore([0, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], p.over, end), bore([C[n - 1], 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0], p.over, end));
      return [['pine', L], ['grain', E], ['bore', merge(B)]];
    },
    round(p) {
      /* grain along z. Foot at -y, arch at +y */
      const a = p.w / 2, b = p.foot, D = p.d / 2, r = 1.5, c = p.top - p.arch, k = c + Math.sqrt(Math.max(0, p.arch * p.arch - a * a)), R = HOLE, arc = []; const t0 = Math.asin(Math.min(1, (k - c) / p.arch)), X = y => y <= k ? a : Math.sqrt(p.arch * p.arch - (y - c) * (y - c));
      for (let i = 0; i <= 28; i++) { const t = t0 + (PI - 2 * t0) * i / 28; arc.push([p.arch * Math.cos(t), c + p.arch * Math.sin(t), Math.cos(t), Math.sin(t)]); }
      const cor = q => [0, 1, 2, 3, 4].map(i => { const t = i * PI / 8; return [q * (a - r + r * Math.sin(t)), -b + r - r * Math.cos(t), q * Math.sin(t), -Math.cos(t)]; }), O = [...cor(-1).reverse(), ...cor(1), ...arc].map(q => [q[0], q[1]]), E = [lid(O, [ringAt(0, 0)], D, 1), lid(O, [ringAt(0, 0)], -D, -1)], L = [];
      const rows = (P, y0) => band(P.map(q => [-D, D].map(z => ({ p: [q[0], q[1], z], n: [q[2], q[3], 0], t: [z, q[0] + q[1]] })))); L.push(rows(cor(1)), rows(cor(-1)));
      /* sides and arch: laid flat, holes cut, then bent to shape */
      const top = 6.2;
      for (const q of [1, -1]) { const g = bend([[-D, -b + r], [D, -b + r], [D, top], [-D, top]], [ringAt(0, 0)], (u, v) => ({ p: [q * X(v), v, -q * u], n: v <= k ? [q, 0, 0] : [q * X(v) / p.arch, (v - c) / p.arch, 0] })); L.push(g); }
      L.push(bend([[-D, -a + r], [D, -a + r], [D, a - r], [-D, a - r]], [ringAt(0, 0)], (u, v) => ({ p: [v, -b, u], n: [0, -1, 0] })));
      const s = 6.2, side = q => { const P = [], t1 = Math.asin((top - c) / p.arch), t2 = Math.acos(s / p.arch); for (let i = 0; i <= 10; i++) { const t = t1 + (t2 - t1) * i / 10; P.push([q * p.arch * Math.cos(t), c + p.arch * Math.sin(t), q * Math.cos(t), Math.sin(t)]); } return rows(P); }; L.push(side(1), side(-1));
      L.push(bend([[-D, -s], [D, -s], [D, s], [-D, s]], [ringAt(0, 0)], (u, v) => { const y = Math.sqrt(p.arch * p.arch - v * v); return { p: [v, c + y, -u], n: [v / p.arch, y / p.arch, 0] }; }));
      const both = (u, v) => R * Math.max(Math.abs(u), Math.abs(v)), B = [bore([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], D, both), bore([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, -1], D, both), bore([0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], b, both), bore([0, 0, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0], p.top - .4, both), bore([0, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0], a - .1, both), bore([0, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], a - .1, both)];
      return [['pine', merge(L)], ['grain', merge(E)], ['bore', merge(B)]];
    },
    angled() { return [['pine', ext(poly([[-10, -16], [10, -16], [10, 16], [-5, 16], [-10, 0]]), -16, 16, 1)]]; },
    curved(p) {
      /* like the cab of a car: black on both ends and on the curved front, wood around it; one blind hole in the foot */
      const D = p.d / 2, x = p.side[1][0] / 2, f = p.foot, S = p.side.map(q => [x - q[0], q[1] - f]).reverse(), n = S.length, L = [lid(S, [], D, 1), lid(S, [], -D, -1)], B = [];
      const N = S.map((a, i) => { const b = S[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }), soft = (i, j) => { const a = N[i], b = N[j]; if (a[0] * b[0] + a[1] * b[1] < .8) return a; const u = a[0] + b[0], v = a[1] + b[1], l = Math.hypot(u, v); return [u / l, v / l]; };
      const at = d => S.map((q, i) => { const u = N[(i + n - 1) % n], v = N[i], k = 1 + u[0] * v[0] + u[1] * v[1]; return [q[0] - (u[0] + v[0]) / k * d, q[1] - (u[1] + v[1]) / k * d]; });
      const strip = (a, b, na, nb, z0, z1, e = 0) => band([[a, na], [b, nb]].map(q => [z0, z1].map(z => ({ p: [q[0][0] + q[1][0] * e, q[0][1] + q[1][1] * e, z], n: [q[1][0], q[1][1], 0], t: [z, q[0][0] + q[0][1]] }))));
      S.forEach((a, i) => { const b = S[(i + 1) % n], na = soft(i, (i + n - 1) % n), nb = soft(i, (i + 1) % n), glass = a[1] > 5.6 - f && b[1] > 5.6 - f && N[i][0] < -.02;
        if (a[1] < .01 - f && b[1] < .01 - f) return;
        L.push(strip(a, b, na, nb, -D, D)); if (glass) B.push(strip(a, b, na, nb, 1 - D, D - 1, .06)); });
      L.push(bend([[-D, -x], [D, -x], [D, x], [-D, x]], [ringAt(0, 0)], (u, v) => ({ p: [v, -f, u], n: [0, -1, 0] })));
      const I = at(.95), deep = f - 12, hole = merge([bore([0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], f, () => deep), bend(ringAt(0, 0), [], (u, v) => ({ p: [u, -deep, v], n: [0, -1, 0] }))]);
      return [['pine', merge(L)], ['jet', merge([lid(I, [], D + .05, 1), lid(I, [], -D - .05, -1), ...B])], ['bore', hole]];
    },
    panel(p) {
      const t = p.t / 2;
      if (!p.c) {   /* wood: the holes from the edges stop at the first hole they meet */
        const x = p.x / 2, y = p.y / 2, R = HOLE, [L, E] = plankBox(-x, x, p.y, p.t, 1.1, PANEL, [-32, 0, 32], [-16, 16]), B = [];
        for (const h of PANEL) { const edge = Math.abs(h[1]) === 16 ? Math.sign(h[1]) : 0, end = edge && h[0] ? Math.sign(h[0]) : 0, lim = (u, v) => R * Math.max(0, v * edge, u * end); for (const q of [1, -1]) B.push(bore([h[0], h[1], 0], [1, 0, 0], [0, 1, 0], [0, 0, q], t, lim)); }
        for (const q of [1, -1]) { for (const c of [-32, 0, 32]) B.push(bore([c, 0, 0], [1, 0, 0], [0, 0, 1], [0, q, 0], y, (u, v) => 16 + R * Math.max(Math.abs(v), u * Math.sign(c)))); for (const c of [-16, 16]) B.push(bore([0, c, 0], [0, 1, 0], [0, 0, 1], [q, 0, 0], x, (u, v) => 32 + R * Math.max(Math.abs(v), u * Math.sign(c)))); }
        return [['pine', L], ['grain', E], ['bore', merge(B)]];
      }
      /* The white one is a hollow tray, measured: thin walls, a flat lid at +t and thirteen tubes, joined by low ribs, that end level with the open edge at -t. */
      const X = p.x / 2, Y = p.y / 2, w = 1.95, f = 2.1, lo = t - f, pts = (x, y, r) => rect(-x, -y, x, y, r).getPoints(5).slice(0, -1).map(q => [q.x, q.y]), O = pts(X, Y, .6), I = pts(X - w, Y - w, 1.1), ring = (h, r) => { const c = []; for (let i = 0; i < 28; i++) c.push([h[0] + r * Math.cos(i * PI / 14), h[1] + r * Math.sin(i * PI / 14)]); return c; };
      const a = skin(O, [[.35, -t, -90], [.1, .1 - t, -45], [0, .35 - t, 0], [0, t - .4, 0], [.12, t - .12, 45], [.4, t, 90]]), b = skin(I, [[0, lo, 0], [0, .3 - t, 0], [-.25, -t, -45]], true);
      const L = [a, b, lid(a.edge([.4, t, 0]), PANEL.map(h => ring(h, 5.4)), t, 1), lid(a.edge([.35, -t, 0]), [b.edge([-.25, -t, 0])], -t, -1), lid(I, PANEL.map(h => ring(h, 6)), lo, -1)];
      const tube = turned([[5.4, t], [5.17, t - .1], [5.08, t - .4], [5.1, .55 - t], [5.3, .35 - t], [5.42, .16 - t], [6.5, .16 - t], [6.82, .32 - t], [7, .7 - t], [7.05, lo - .7], [7.6, lo + .1], [5.4, lo + .1]], null, 0, 28); PANEL.forEach(h => L.push(move(tube.clone(), h[0], h[1])));
      const rib = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = box(0, 0, (2.7 - t + lo) / 2, l - 13.4, 1.15, lo + t - 2.7); g.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])); L.push(move(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); };
      for (const y of [16, -16]) { for (const x of [-32, 0, 32]) rib([x, 0], [x, y]); const q = y * 11.7 / 16; for (const x of [-16, 16]) { rib([x - 16, y], [x, q]); rib([x, q], [x + 16, y]); } }
      return [['white', merge(L)]];
    },
    gear(p) {
      /* z from +7 (open side, flat) to -7 (domed ends of the teeth); the middle and the wall between the teeth are shorter than the teeth */
      const g = GEAR[p.z], t = p.t / 2, lo = t - g.hub, wl = t - g.wall, big = p.z === 27, O = teeth(p.z, g.out), I = teeth(p.z, g.inn), L = [], k = .35, m = .5;
      const a = skin(O, [[m, wl, -90], [m * .3, wl + m * .3, -45], [0, wl + m, 0], [0, t - k, 0], [k * .3, t - k * .3, 45], [k, t, 90]]), b = skin(I, [[0, wl, 0], [0, t - k, 0], [k * .3, t - k * .3, 45], [k, t, 90]], true); L.push(a, b, lid(a.edge([k, t, 0]), [b.edge([k, t, 0])], t, 1), lid(a.edge([m, wl, 0]), [I], wl, -1));
      const top = t - (big ? 3.2 : 4), W = []; for (let i = 0; i < 48; i++) W.push([g.web * Math.cos(i * PI / 24), g.web * Math.sin(i * PI / 24)]);
      const H = g.holes.map(h => { const c = []; for (let i = 0; i < 16; i++) c.push([h[0] + 6 * Math.cos(i * PI / 8), h[1] + 6 * Math.sin(i * PI / 8)]); return c; }); L.push(lid(W, H, top, 1), lid(W, H, lo + 3.6, -1));
      const up = t - g.sink, rim = turned([[5.15, lo + 1.3], [5.45, lo + .4], [5.8, lo], [6.5, lo], [7, lo + .5], [7, up - .8], [6.75, up - .2], [6.3, up], [5.7, up], [5.3, up - .3], [5.15, up - .7], [5.15, up - 3.4], [4.95, up - 3.6], [4.95, up - 5.6], [5.15, up - 5.8]], null, 0, 24); g.holes.forEach(h => L.push(move(rim.clone(), h[0], h[1])));
      if (big) { L.push(turned([[41.5, top - .5], [42.4, top - .5], [42.4, t - 1.6], [41.5, t - 1.6]], null, 0, 54)); for (let i = 0; i < 4; i++) for (const x of [8, 24, 40]) { const r = box(x, 0, t - 2.4, x > 30 ? 5 : 3, .9, 3); r.rotateZ(i * PI / 2 + 40 * PI / 180); L.push(r); } }
      /* the ends of the teeth: solid posts with a dome, standing above the wall; inside each tooth a floor that falls away towards the tip */
      const f = [g.post, ...g.out.filter(q => q[0] > g.post[0] + .3)], F = [...f, ...f.slice().reverse().map(q => [q[0], -q[1]])], n = F.length, cx = (g.post[0] + f[f.length - 1][0]) / 2 + .2, V = F.map((q, i) => { const a = F[(i + n - 1) % n], b = F[(i + 1) % n], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y); return [x / l, y / l]; });
      const r = 2.3, row = (k, z, c, d, u = 0) => [...F, F[0]].map((q, i) => ({ p: [cx + (q[0] - cx) * k - (i % n === 0 || i % n === n - 1 ? u : 0), q[1] * k, z], n: [V[i % n][0] * c, V[i % n][1] * c, d] })), rows = [row(1, wl + 1, 1, 0, 1.7)]; /* the inner side of a post leans against the wall */ for (let i = 0; i <= 6; i++) { const w = i * PI / 12; rows.push(row(1 - .72 * (1 - Math.cos(w)), -t + r - r * Math.sin(w), Math.cos(w), -Math.sin(w))); }
      const end = merge([band(rows), lid(rows[7].slice(0, n).map(q => q.p), [], -t, -1), lid(F, [], wl + 1, 1)]), x0 = g.web - .5, x1 = g.inn[4][0], ramp = prism([[x0, wl + 2.2], [x1, wl + 2.2], [x1, t - 5.4], [x0, t - 2]], -1.4, 1.4); ramp.rotateX(PI / 2);
      for (let i = 0; i < p.z; i++) for (const q of [end, ramp]) { const c = q.clone(); c.rotateZ(i * 2 * PI / p.z); L.push(c); }
      return [[p.c, merge(L)]];
    },
    wheel(p) {
      /* +z is the plug side. The tyre is w wide; a shoulder stands so mm further out and stops against the wood, then the hollow plug follows. */
      const w = p.w / 2, R = p.r, h = p.hub, big = R > 25, B = R - (big ? 1.35 : .95), k = big ? 1 : .62, so = w + p.so, end = so + p.stub, rub = [], S = [];
      const side = (q, d) => [[h - .6, q * (w - d - 2)], [h - .6, q * (w - d - .5)], [h + .15, q * (w - d - .15)], [h + .5, q * (w - .8 * d)], [h + 1.1, q * (w - .3)], [h + 2, q * w], [R - 4.4 * k, q * w], [R - 3 * k, q * (w - .45 * k)], [B - .5 * k, q * (w - 1.9 * k)], [B, q * (w - 3.2 * k)]];
      rub.push(turned([...side(-1, p.out), ...side(1, p.in).reverse()], null, 0, 72), turned([[B - .5, -.35], [R - .5, -.35], [R - .3, 0], [R - .5, .35], [B - .5, .35]], null, 0, 72));
      /* two rows of lugs, half a step apart; each bends over the shoulder and runs out on the side */
      const prof = [[B - .5, .2], [R, .2], [R, w - 3.5 * k], [R - .28 * k, w - 2.4 * k], [R - .95 * k, w - 1.35 * k], [R - 1.95 * k, w - .6 * k], [R - 3.1 * k, w - .12], [R - 4 * k, w - .3], [B - .5, w - 4 * k]], g0 = new T.ExtrudeGeometry(poly(prof), { depth: 1, bevelEnabled: false, steps: 1 }), q0 = g0.attributes.position, top = big ? 1.2 : 1.35;
      for (let i = 0; i < q0.count; i++) q0.setZ(i, (q0.getZ(i) - .5) * 2 * (top + Math.min(1.2, (R - q0.getX(i)) * .3))); g0.rotateX(PI / 2); const lug = soft(g0, 35), back = lug.clone(); back.rotateX(PI);
      for (let i = 0; i < p.lugs; i++) for (const q of [0, 1]) { const g = (q ? back : lug).clone(); g.rotateZ((i + q / 2) * 2 * PI / p.lugs); rub.push(g); }
      /* the white front: a ring and three spokes, sunk fields between them, three small openings round the middle */
      const z0 = -w + p.out, s = big ? 4.5 : 3.15, ro = h - 1.8 * (big ? 1 : .6), ri = big ? 6.4 : 5.9, arc = (r, a, b, n) => { const L = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; L.push([r * Math.cos(t), r * Math.sin(t)]); } return L; };
      const ring = [], field = [], eye = []; for (let i = 0; i < 60; i++) ring.push([h * Math.cos(i * PI / 30), h * Math.sin(i * PI / 30)]);
      for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3, m = a + PI / 3, c = a + 2 * PI / 3; field.push([...arc(ro, a + Math.asin(s / ro), c - Math.asin(s / ro), 12), ...arc(ri, c - Math.asin(s / ri), a + Math.asin(s / ri), 6)]); eye.push([...arc(4.6, m - .46, m + .46, 6), [3.3 * Math.cos(m + .22), 3.3 * Math.sin(m + .22)], [2.75 * Math.cos(m), 2.75 * Math.sin(m)], [3.3 * Math.cos(m - .22), 3.3 * Math.sin(m - .22)]]); }
      const cut = (out, holes, a, b) => { const q = poly(out); holes.forEach(o => q.holes.push(new T.Path(o.map(v => new T.Vector2(v[0], v[1]))))); return ext(q, a, b, .3, 12); };
      S.push(cut(ring, [...field, ...eye], z0, z0 + 2.4)); const dim = [cut(ring.map(q => [q[0] * .97, q[1] * .97]), eye, z0 + 1.3 * k + .2, z0 + 3.4)], dark = turned([[0, z0 + 3.5], [5, z0 + 3.5], [5, z0 + 4], [0, z0 + 4]], null, 0, 20);
      /* the white back: a rim, a sunk floor (on the large wheel with three raised fields), the stepped middle and the plug */
      const z1 = w - p.in, fl = z1 - (big ? 2.6 : 1.1);
      S.push(turned([[h - 1.5 * k - .3, fl - 2], [h, fl - 2], [h, z1 - .3], [h - .3, z1], [h - 1.2 * k - .1, z1], [h - 1.5 * k - .3, z1 - .4]], null, 0, 60), turned([[3.6, fl - 1.5], [h - .5, fl - 1.5], [h - .5, fl], [7.15, fl], [7.15, so - 1.5], [6.95, so - 1.25], [6.5, so - 1.2], [6.45, so - .5], [6.2, so - .12], [5.8, so], [4.9, so], [3.6, so]], null, 0, 48));
      if (big) for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; S.push(cut([...arc(h - 1.6, a, a + PI / 3, 10), ...arc(10.3, a + PI / 3, a, 6)], [], fl - .5, fl + .8)); }
      S.push(turned([[3.6, so - 4], [4.92, so - 4], [4.92, end - 3.4], [5, end - 3.2], [5, end - 1.3], [4.75, end - .5], [4.2, end], [3.75, end], [3.6, end - .2]], [PI / 6], big ? 1.9 : 1.7, 36));
      return [['rubber', merge(rub)], ['white', merge(S)], ['dim', merge(dim)], ['slot', dark]];
    },
    disc(p) {
      /* measured: a thin web, a rim with a deep groove that holds the black ring, and five tubes that stand out on both sides */
      const h = p.t / 2, z = p.rim / 2, R = p.r, half = [[19.7, .9], [22.45, z - .5], [22.85, z - .12], [23.25, z], [23.65, z - .18], [R - .08, z - .7], [R, z - 1.15], [R - .2, z - 1.6], [23.1, 1.65], [22.3, 1.3], [21.75, .9], [21.5, .45]], mir = P => [...P, ...P.slice().reverse().map(q => [q[0], -q[1]])];
      const W = [], H = DISC_HOLES.map(q => { const c = []; for (let i = 0; i < 24; i++) c.push([q[0] + 5.7 * Math.cos(i * PI / 12), q[1] + 5.7 * Math.sin(i * PI / 12)]); return c; }); for (let i = 0; i < 72; i++) W.push([21.85 * Math.cos(i * PI / 36), 21.85 * Math.sin(i * PI / 36)]);
      const tube = turned(mir([[7, .85], [6.76, 1.2], [6.66, h - .7], [6.5, h - .25], [6.25, h - .04], [6.05, h], [5.85, h - .07], [5.65, h - .32], [5.38, 1.35], [5.08, 1.1]]), null, 0, 32);
      /* the sloping inside of the rim makes room for the outer tubes */
      const rim = turned(mir(half), null, 0, 96), a = rim.attributes.position; for (let i = 0; i < a.count; i++) {
        const x = a.getX(i), y = a.getY(i), r = Math.hypot(x, y), d = Math.atan2(y, x), e = 16 * Math.sin(((d - PI / 4) % (PI / 2) + PI / 2 + PI / 4) % (PI / 2) - PI / 4), g = Math.abs(e) < 6 ? Math.sqrt(256 - e * e) + Math.sqrt(36 - e * e) : 0;
        if (r < 19.75 && g > r) a.setXYZ(i, x * g / r, y * g / r, Math.sign(a.getZ(i)) * (.9 + (g - 19.7) / 2.75 * (z - 1.4)));
      }
      /* and the tubes stay inside the groove */
      const tubes = DISC_HOLES.map(q => { const g = move(tube.clone(), q[0], q[1]), b = g.attributes.position; for (let i = 0; i < b.count; i++) { const x = b.getX(i), y = b.getY(i), r = Math.hypot(x, y); if (Math.abs(b.getZ(i)) < 1.3 && r > 21.3) b.setXY(i, x * 21.3 / r, y * 21.3 / r); } return g; });
      return [['white', merge([rim, lid(W, H, .9, 1), lid(W, H, -.9, -1), ...tubes])]];
    },
    tyre(p) {
      /* a shiny rubber ring: flat sides, slanted shoulders, a narrow tread, and a rib inside that holds the disc */
      const h = p.t / 2, R = p.r, half = [[p.ri, 1.3], [p.ri + .7, 2.1], [p.ri + .7, 3.3], [p.ri + 1.4, h], [R - 2.65, h], [R - 1.2, 2.95], [R - .2, 1.5], [R, 1.25]];
      return [['jet', turned([...half, ...half.slice().reverse().map(q => [q[0], -q[1]])], null, 0, 64)]];
    },
    pulley(p) {
      /* one face: a raised rim, four round ridges and a notched middle; the other face: flat, with two split pegs that snap in */
      const t = p.t / 2, R = p.r, f = t - 2.1, P = [[6.3, -t], [R - .5, -t], [R, .5 - t], [R, t - 1], [R - .2, t - .45], [R - .65, t - .08], [R - 1.1, t], [R - 1.55, t - .2], [R - 1.8, t - .75], [R - 1.9, f]];
      for (const r of [18.7, 15.45, 12.2, 8.95]) { P.push([r + 1.15, f]); for (let i = 0; i <= 8; i++) P.push([r + 1.05 * Math.cos(i * PI / 8), t - 1.05 + 1.05 * Math.sin(i * PI / 8)]); P.push([r - 1.15, f]); }
      P.push([6.3, f]);
      const c = 3.8, e = 6.55, w = Math.asin(c / e), hub = new T.Shape(), turn = (k, q) => { const C = Math.cos(k * PI / 2), S = Math.sin(k * PI / 2); return [q[0] * C - q[1] * S, q[0] * S + q[1] * C]; };
      for (let i = 0; i < 4; i++) { hub[i ? 'lineTo' : 'moveTo'](...turn(i, [c, -c])); hub.lineTo(...turn(i, [e * Math.cos(w), -c])); hub.absarc(0, 0, e, i * PI / 2 - w, i * PI / 2 + w, false); }
      const a = 4.6, b = 1.75, X = []; for (let k = 0; k < 4; k++) for (const v of [[a, .5 - b], [a, b - .5], [a - .15, b - .15], [a - .5, b], [b, b], [b, a - .5], [b - .15, a - .15]]) X.push(turn(k, v));
      hub.holes.push(new T.Path(X.reverse().map(v => new T.Vector2(v[0], v[1]))));
      const pegs = [], h = p.peg, G = [[2.9, 1.4], [2.9, h - .3], [3.2, h], [4.2, h], [4.65, h - .5], [4.65, h - 2.6], [4.1, h - 3.1], [4.1, h - 3.9], [4.55, h - 4.2], [4.55, 1.4]].map(v => [v[0], -t - v[1]]), G0 = [[2.9, 0], [2.9, 1.4], [4.55, 1.4], [4.55, 0]].map(v => [v[0], -t - v[1]]); for (const s of [1, -1]) pegs.push(move(turned(G, [0, PI], 1.5, 24), 16 * s, 0), move(turned(G0, null, 0, 24), 16 * s, 0));
      return [['teal', merge([turned(P, null, 0, 72), ext(hub, -t, t, .35, 12), ...pegs])]];
    },
    axle(p) {
      const a = 4.5, b = 1.65, o = .55, i = .8, S = new T.Shape(), Q = (x, y) => [x, y]; S.moveTo(-b + o, -a);
      for (let k = 0; k < 4; k++) { const c = [1, 0, -1, 0][k], d = [0, 1, 0, -1][k], r = (x, y) => [x * c - y * d, x * d + y * c]; S.lineTo(...r(b - o, -a)); S.quadraticCurveTo(...r(b, -a), ...r(b, -a + o)); S.lineTo(...r(b, -b - i)); S.quadraticCurveTo(...r(b, -b), ...r(b + i, -b)); S.lineTo(...r(a - o, -b)); S.quadraticCurveTo(...r(a, -b), ...r(a, -b + o)); }
      return [['teal', ext(S, -p.L / 2, p.L / 2, .7, 5)]];
    },
    bucket() {
      const { side: S, z: Z, wall: w, pair, one, pairY: Y, oneY: O } = BUCKET, [C, B, A] = S, out = [A, ...S.slice(3), [17, C[1]]];
      /* the wall's outer path, moved inwards by d */
      const inset = d => out.map((p, i) => { const a = out[i - 1] || p, b = out[i + 1] || p, u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], l = Math.hypot(...u) || 1, k = Math.hypot(...v) || 1, x = u[1] / l + v[1] / k, y = -u[0] / l - v[0] / k, m = Math.hypot(x, y), c = l > 1 && k > 1 && i && i < out.length - 1 ? m / 2 : 1; return [p[0] + x / m * d / c, p[1] + y / m * d / c]; });
      const inn = inset(w), root = inset(w / 2), e = [(B[0] - A[0]) / 78.1, (B[1] - A[1]) / 78.1], lip = d => [A[0] + e[0] * d / e[1], A[1] + d], n = inn.length; inn.splice(0, 1, lip(.9), [66.5, A[1] + w]); inn.splice(n, 1, [19.4, 36], [20.4, 41.5], [20.7, C[1]]);   /* thin at the lip, thicker at the rim */
      const plate = (cy, y0, y1, rx) => { const s = new T.Shape(), R = root.filter(p => p[1] > y0 + .6 && p[1] < y1 - .4), low = root.filter(p => p[1] <= y0 + .6).pop(); s.moveTo(18.2, y1); s.lineTo(0, y1); s.absellipse(0, (y0 + y1) / 2, rx, (y1 - y0) / 2, PI / 2, PI * 1.5, false, 0); if (low && y0 < 0) s.lineTo(low[0] + 1, y0 - .3); else s.lineTo(18.2, y0); R.forEach(p => s.lineTo(p[0], p[1])); hole(s, 0, cy); return s; };
      const L = [prism([A, ...S.slice(3), [17.05, 35.4], [C[0], 36], C, ...inn.slice().reverse()], .6 - Z, Z - .6), box(16.95, 24.4, 0, 1.1, 23.6, 36)];
      const band = [C, B, A, [68.2, A[1] + .1], [66.8, -15.6], [28.6, 34.6], [27.4, 35.7], [C[0], 36]], pl = plate(0, Y[0], Y[1], 14.6);
      for (const q of [1, -1]) { const f = (s, a, b, k) => q > 0 ? ext(s, a, b, k) : ext(s, -b, -a, k); L.push(f(poly(S), Z - 2.6, Z - .8, .4), f(poly(band), Z - 2.6, Z, .5), f(pl, pair[0], pair[1], .6)); }
      L.push(ext(plate(32, O[0], O[1], 10), one[0], one[1], .6));
      for (let i = -2; i <= 2; i++) L.push(prism([[65.5, A[1] + w - .2], lip(.5), lip(w + 2.1)], i * 15.7 - 2.6, i * 15.7 + 3.2));   /* five ramps along the lip */
      return [['yellow', merge(L)]];
    },
    hook(p) {
      const h = p.t / 2, b = p.bore, C = new T.CatmullRomCurve3(HOOK.map(q => new T.Vector3(q[0], q[1], 0)), true).getPoints(110).slice(0, -1), body = new T.Shape(C.map(v => new T.Vector2(v.x, v.y)));
      const g = new T.ExtrudeGeometry(body, { depth: p.ta - 3.6, bevelEnabled: true, bevelThickness: 1.8, bevelSize: 2.1, bevelOffset: -2.1, bevelSegments: 5, curveSegments: 1 }); g.translate(0, 0, 1.8 - p.ta / 2);
      /* the arm gets thicker where it meets the eye */
      const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const d = Math.hypot(q.getX(i), q.getY(i)); q.setZ(i, q.getZ(i) * (1 + .45 * Math.max(0, Math.min(1, (16 - d) / 6)))); }
      return [['yellow', merge([soft(g, 60), turned([[b, 1 - h], [b + .9, -h], [p.r - 1.4, -h], [p.r - .4, .4 - h], [p.r, 1.4 - h], [p.r, h - 1.4], [p.r - .4, h - .4], [p.r - 1.4, h], [b + .9, h], [b, h - 1]], null, 0, 40)])]];
    },
    crank(p) {
      const s = new T.Shape(), r = p.r, q = p.r2, e = q + .45, k = Math.asin((r - e) / p.a); s.absarc(p.a, 0, e, -PI / 2 + k, PI / 2 - k, false); s.absarc(0, 0, r, PI / 2 - k, PI * 1.5 + k, false); hole(s, 0, 0); hole(s, p.a, 0, p.bore);
      return [['green', merge([ext(s, 0, p.t, .8), move(turned([[p.bore, .2], [q - .3, .2], [q - .3, p.t - 1], [q + .4, p.t - .1], [q + .15, p.t + .6], [q, p.t + 1.6], [q, p.L - .3], [q - .3, p.L], [p.bore + .2, p.L], [p.bore, p.L - .2]], null, 0, 36), p.a, 0)])]];
    },
    link(p) {
      const L = (p.h - 1) * U, G = [], w = p.bar, x = Math.sqrt(p.r * p.r - w * w); for (const c of [0, L]) { const e = circle(p.r); hole(e, 0, 0); G.push(move(ext(e, -p.t / 2, p.t / 2, .6, 28), c, 0)); }
      const s = poly([[x - .6, -w], [L - x + .6, -w], [L - x + .6, w], [x - .6, w]]); if (p.h > 2) hole(s, U, 0); G.push(ext(s, -p.tb / 2, p.tb / 2, .4)); return [['black', merge(G)]];
    },
    lamp(p) {
      /* one end closed by a ribbed dome (-z), the other end open (+z), with a tube for a pin in the middle */
      const h = p.t / 2, r = p.r, e = p.r2, d = p.dome, y = -h + d, a = e - .7, S = (a * a + (d - .3) * (d - .3)) / (2 * (d - .3)), z = q => -h + S - Math.sqrt(Math.max(0, S * S - q * q)), P = []; for (let i = 0; i <= 8; i++) P.push([a * i / 8, z(a * i / 8)]);
      P.push([e - .25, y - .1], [e, y + .45], [r, h - .25], [r - .2, h], [r - 1.5, h], [r - 1.7, h - .25], [r - 1.9, y + 1.2], [p.tube + .1, y + 1.2], [p.tube, h - .4], [p.tube - .2, h - .2], [p.bore + .2, h - .2], [p.bore, h - .4], [p.bore - .2, y + .3], [0, y + .3]);
      const ribs = []; for (let i = -3; i <= 3; i++) { const v = i * 2.7, m = Math.sqrt(9.2 * 9.2 - v * v), c = []; for (let j = 0; j <= 8; j++) { const u = m * (j / 4 - 1); c.push(new T.Vector3(u, v, z(Math.hypot(u, v)) - .02)); } ribs.push(new T.TubeGeometry(new T.CatmullRomCurve3(c), 10, .13, 5)); }
      /* the cut ends of the clear walls look dark */
      const edge = (a, b, w) => turned([[a, w], [b, w], [b, w + .06], [a, w + .06]], null, 0, 48), rims = [edge(r - 1.62, r - .12, h - .04), edge(p.bore + .12, p.tube - .12, h - .24)]; ribs.push(turned([[e - .5, y + .1], [e + .03, y + .5], [e + .03, y + 1.1], [e - .5, y + .7]], null, 0, 48));
      return [['pink', turned(P, null, 0, 48)], ['berry', merge(rims)], ['rib', merge(ribs)]];
    },
    bendy(p, bend) {
      /* measured: a split plug, three stop discs on a thin neck, a dome, then the soft tube; the same again at the other end */
      const C = bendy(bend), n = C.pts.length, r = p.stop, k = 2.36, pts = C.pts.filter((q, i) => i >= 5 && i <= n - 6 && (i < 8 || i > n - 9 || i % 2 === 0)).map(q => [q[0], 0, q[1]]), D = [[0, 0]];
      for (const z of [0, 4, 8]) D.push([r - .2, z], [r, z + .2], [r, z + 1.5], [r - .2, z + 1.7], [k, z + 1.7], [k, z + 4 - (z > 7 ? .2 : 0)]);
      D.push([r - .15, 11.8], [6.32, 12.2], [6.35, 12.9], [6.3, 13.4], [6.05, 14.4], [5.63, 15.4], [4.96, 16.4], [3.88, 17.4], [3.1, 17.9], [2.5, 18.3], [k, 18.6], [0, 18.6]);
      const stop = turned(D, null, 0, 30), plug = turned([[0, -p.plug], [3.7, -p.plug], [p.r - .12, 1.05 - p.plug], [p.r, 1.5 - p.plug], [p.r, .1], [0, .1]], [.9, .9 + PI], 1.9, 30), web = lathe([[0, .3 - p.plug], [1.25, .3 - p.plug], [1.25, .1], [0, .1]], 10);
      const a = merge([stop, plug, web]), b = a.clone(); b.rotateX(PI); b.rotateY(Math.atan2(C.dir[0], C.dir[1])); b.translate(C.end[0], 0, C.end[1]); return [['black', merge([curveTube(pts, k, 44), a, b])]];
    },
    spool(p) {
      /* measured: two flat discs on a drum, a smooth neck that turns in a hole, then the same thread as on the rods */
      const h = p.t / 2, r = p.r, f = p.rim, d = p.drum, P = [[0, 3 - h], [p.bore, 3 - h], [p.bore, .3 - h], [p.bore + .3, -h], [r - .5, -h], [r - .15, .15 - h], [r, .5 - h], [r, f - .4 - h], [r - .4, f - h], [d, f - h], [d, h - f], [r - .4, h - f], [r, h - f + .4], [r, h - .5], [r - .15, h - .15], [r - .5, h], [6.6, h], [6.45, h + .15], [6.4, h + .56], [4.86, h + .56], [4.86, h + p.neck - .4], [4.6, h + p.neck], [0, h + p.neck]];
      /* the cord: one layer around the drum, with two turns that cross it */
      const c = 1.3, Q = [], turns = 8, zc = d + c, w = h - f - c - .2; for (let i = 0; i <= turns * 16; i++) { const t = i / 16, a = t * 2 * PI, z = -w + 2 * w * t / turns; Q.push([zc * Math.cos(a), zc * Math.sin(a), z + .5 * Math.sin(a * .37)]); }
      const over = (a0, z0, z1) => { const L = []; for (let i = 0; i <= 28; i++) { const t = i / 28, a = a0 + t * 2.6 * PI, e = Math.min(1, t * 8, (1 - t) * 8), R = zc + 1.75 * e; L.push([R * Math.cos(a), R * Math.sin(a), z0 + (z1 - z0) * t]); } return new T.TubeGeometry(new T.CatmullRomCurve3(L.map(q => new T.Vector3(...q))), 64, c, 6); };
      const cord = new T.TubeGeometry(new T.CatmullRomCurve3(Q.map(q => new T.Vector3(...q))), turns * 22, c, 6);
      return [['grey', merge([turned(P, null, 0, 48), screw(h + p.neck - .3, h + p.L)])], ['rubber', merge([cord, over(.4, -w + 3, w - 4), over(2.7, w - 2.6, -w + 5)])]];
    },
    tube(p) { /* measured: a little thinner towards the rounded end (-z) */ const h = p.L / 2, R = p.r, r = p.r2, b = p.bore; return [['red', turned([[b, .3 - h], [b + .3, -h], [r - .6, -h], [r - .17, .17 - h], [r, .6 - h], [R - .12, h - .9], [R, h - .8], [R, h - .2], [R - .2, h], [b + .3, h], [b, h - .3]], null, 0, 32)], ['redin', sleeve(b, .5 - h, h - .5)]]; },
    tee(p) {
      /* measured: a short cross tube with a hole right through, a slimmer stem with a thicker end. Cross tube along y, stem along +x */
      const h = p.bar, R = p.r, b = p.bore, s = p.stem, x1 = p.L - p.endL, a = turned([[b, -h + .5], [b + .35, -h], [R - .25, -h], [R, .25 - h], [R, h - .25], [R - .25, h], [b + .35, h], [b, h - .5]], null, 0, 36); a.rotateX(PI / 2);
      const A = [], B = []; for (let i = 0; i <= 32; i++) { const t = i * PI / 16, c = Math.cos(t), d = Math.sin(t), n = [0, c, d], x0 = Math.sqrt(R * R - s * s * d * d) - .15; A.push({ p: [x0, s * c, s * d], n }); B.push({ p: [x1 + .3, s * c, s * d], n }); }
      const e = turned([[0, p.L - 14], [b, p.L - 14], [b, p.L - .4], [b + .35, p.L], [p.end - .25, p.L], [p.end, p.L - .25], [p.end, x1 + .25], [p.end - .25, x1], [s - .3, x1], [s - .3, p.L - 15], [0, p.L - 15]], null, 0, 36); e.rotateY(PI / 2);
      /* light shines through the walls: the holes glow orange */
      const i1 = sleeve(b, .7 - h, h - .7), i2 = sleeve(b, p.L - 13.9, p.L - .7, true); i1.rotateX(PI / 2); i2.rotateY(PI / 2);
      return [['yellow', merge([a, band([A, B]), e])], ['amber', merge([i1, i2])]];
    },
    elbow(p) {
      /* measured: a long arm along x with a sharp end, a shorter one along y with a rounded end, a round corner */
      const r = p.r, b = p.bore, arm = (L, q) => turned([[0, 0], [r, 0], [r, L - q], ...(q > .5 ? [[r - q * .13, L - q * .5], [r - q * .5, L - q * .13]] : []), [r - q, L], [b + .15, L], [b, L - .15], [b, L - 10.5], [0, L - 10.5]], null, 0, 32), A = arm(p.L, .25), B = arm(p.L2, 1), c = new T.SphereGeometry(r, 28, 18); A.rotateY(PI / 2); B.rotateX(-PI / 2);
      const ia = sleeve(b, r + .15, p.L - .3, true), ib = sleeve(b, r + .15, p.L2 - .3, true); ia.rotateY(PI / 2); ib.rotateX(-PI / 2);
      return [['black', merge([A, B, c])], ['hollow', merge([ia, ib])]];
    },
    ring(p) { const s = circle(p.r), t = p.t / 2; hole(s, 0, 0); return [[p.c, ext(s, -t, t, p.t > 6 ? 2 : 1.2, 32)]]; },
    pin(p) {
      /* a hollow split pin with a collar in the middle, so the two pieces it joins never touch; one slit is open at one end, the opposite slit at the other end */
      const h = p.L / 2, c = p.collar / 2, B = 2.55, w = 1.7, r = 4.95, a = c + 4.25, b = c + 5.65, head = [[B, b - .1], [4.3, b - .1], [4.35, b], [r - .1, b + .15], [r, b + .4], [r, h - 1.2], [r - .3, h - .45], [r - .95, h], [B, h]], down = q => q.map(c => [c[0], -c[1]]);
      const mid = [[B, -b], [4.35, -b], [4.35, -a - .1], [r - .1, -a], [r, -a + .2], [r, -c], [p.rc - .15, -c], [p.rc, -c + .15], [p.rc, c - .15], [p.rc - .15, c], [r, c], [r, a - .2], [r - .1, a], [4.35, a + .1], [4.35, b], [B, b]];
      return [['dark', merge([turned(head, [0], w, 32), turned(mid, [0, PI], w, 32), turned(down(head), [PI], w, 32)])]];
    },
    nut(p) {
      const L = [ext(hex(p.f, 5), 0, p.t, .7)]; for (let i = 0; i < 40; i++) { const g = box(6.75, 0, p.t, 2.3, .42, .5); g.rotateZ(i * PI / 20); L.push(g); } return [['black', merge(L)]];
    },
    rod(p) { return [['grey', screw(-p.L / 2, p.L / 2, true)]]; },
    bolt(p) {
      /* the head is really slotted: a full plate below, two halves above */
      const f = 16.6, H = 9, d = 4.6, R = f / Math.sqrt(3), c = [0, 1, 2, 3, 4, 5].map(i => [R * Math.cos(i * PI / 3 + PI / 6), R * Math.sin(i * PI / 3 + PI / 6)]), g = 1.7;
      const yR = R - g / Math.sqrt(3), half = [[g, -yR], [c[5][0], c[5][1]], [c[0][0], c[0][1]], [g, yR]], L = [ext(poly(c), -H + d, 0, .5), ext(poly(half), -H, -.6, .45), ext(poly(half.map(q => [-q[0], q[1]]).reverse()), -H, -.6, .45), screw(-.3, p.L)];
      return [['grey', merge(L)]];
    },
    blue(p) {
      /* hollow, split along its whole length on one side; eight flat sides on the shaft, a thick neck and a wide head with four slots */
      const B = 2.6, r = p.r, L = p.L, w = 1.3, shaft = turned([[B, -.4], [B, L], [r - .9, L], [r - .25, L - .7], [r, L - 1.8], [r, 1], [r, -.4]], [0], w, 48), q = shaft.attributes.position;
      for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), d = Math.hypot(x, y); if (d < 3.4) continue; const a = Math.atan2(y, x) + PI / 8, f = ((a % (PI / 4)) + PI / 4) % (PI / 4) - PI / 8, m = Math.min(d, 4.68 / Math.cos(f)); q.setXY(i, x * m / d, y * m / d); }
      const neck = [[B, .1], [6.6, .1], [6.75, 0], [6.9, -.3], [7.1, -1.4], [7.15, -3], [7.5, -5], [8.2, -6.5], [9.3, -8], [10.8, -9.3], [12.3, -10.3], [13, -10.75], [13, -11.2], [B, -11.2]], top = [[B, -11], [13.35, -11], [13.55, -11.5], [13.45, -12.05], [13, -12.5], [11.2, -13.1], [5.5, -13.7], [3, -p.head], [B, -p.head]];
      return [['blue', merge([soft(shaft, 24), turned(neck, [0], w, 48), turned(top, [0, PI / 2, PI, 1.5 * PI], 2.3, 48)])]];
    }
  };

  const cache = {};
  function geos(type, bend) { if (bend !== undefined) return make[PARTS[type].k](PARTS[type], bend); return cache[type] || (cache[type] = make[PARTS[type].k](PARTS[type])); }
  function model(type, bend) {
    const G = new T.Group();
    for (const [m, g] of geos(type, bend)) { const o = new T.Mesh(g, mat(m)); o.userData.m = m; o.castShadow = o.receiveShadow = true; G.add(o); }
    return G;
  }

  /* ---- placing ---- */
  function place(obj, p, away) {
    const f = away || 0; obj.position.set(p.p[0] + p.f[0] * f, p.p[1] + p.f[1] * f, p.p[2] + p.f[2] * f);
    obj.quaternion.set(...quat(p));
  }

  /* ---- light, shared by the stage and the small pictures ---- */
  function light(scene, renderer, shadows) {
    renderer.outputEncoding = T.sRGBEncoding; renderer.physicallyCorrectLights = false;
    const env = new T.Scene(), b = (c, i, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); env.add(m); };
    b('#ffffff', .5, 0, 0, 0, 60, 60, 60); b('#ffffff', 1.9, 0, 24, 0, 26, 1, 26); b('#fff4e2', 3, -24, 8, 10, 1, 22, 22); b('#e6f1ff', 2, 24, 4, -6, 1, 18, 26); b('#8a8a8a', .4, 0, -28, 0, 58, 1, 58);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .03).texture; pm.dispose();
    const key = new T.DirectionalLight('#fff6e8', 1.25); key.position.set(-180, 420, 260); scene.add(key, key.target);
    const rim = new T.DirectionalLight('#dfeaff', .45); rim.position.set(260, 160, -300); scene.add(rim);
    if (shadows) {
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
      Object.assign(key.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 20, far: 1200 }); key.shadow.bias = -.0006; key.shadow.normalBias = .6; key.shadow.radius = 5;
    }
    return key;
  }
  const tone = (G, pale) => { if (G.userData.pale === !!pale) return; G.userData.pale = !!pale; G.children.forEach(c => { c.material = mat(c.userData.m, pale); }); };
  root.MODELS = { model, place, light, tone };
})(this);

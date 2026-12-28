/* Reads an OpenSim model (.osim, file versions 1.9 to 4.6) and does the geometry that OpenSim does:
   where every body is in a given pose, and which way every muscle runs, including the wrapping around bones.
   Wrapping, the joint of the shoulder blade and frames built from stations follow OpenSim's own code (Apache License 2.0,
   (c) Stanford University and the Authors): GeometryPath, WrapCylinder, WrapSphere, WrapEllipsoid, ScapulothoracicJoint,
   StationDefinedFrame. Checked against OpenSim 4.6 with stress/scripts/cmp.mjs: 154 models, 25 poses each. */
export const ID = () => ({ R: [1, 0, 0, 0, 1, 0, 0, 0, 1], p: [0, 0, 0] });
export const mm = (A, B) => [
  A[0] * B[0] + A[1] * B[3] + A[2] * B[6],
  A[0] * B[1] + A[1] * B[4] + A[2] * B[7],
  A[0] * B[2] + A[1] * B[5] + A[2] * B[8],
  A[3] * B[0] + A[4] * B[3] + A[5] * B[6],
  A[3] * B[1] + A[4] * B[4] + A[5] * B[7],
  A[3] * B[2] + A[4] * B[5] + A[5] * B[8],
  A[6] * B[0] + A[7] * B[3] + A[8] * B[6],
  A[6] * B[1] + A[7] * B[4] + A[8] * B[7],
  A[6] * B[2] + A[7] * B[5] + A[8] * B[8],
];
export const mv = (A, v) => [
  A[0] * v[0] + A[1] * v[1] + A[2] * v[2],
  A[3] * v[0] + A[4] * v[1] + A[5] * v[2],
  A[6] * v[0] + A[7] * v[1] + A[8] * v[2],
];
export const tr = (A) => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mulS = (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len = (a) => Math.hypot(a[0], a[1], a[2]),
  unit = (a) => {
    const l = len(a);
    return l > 1e-12 ? mulS(a, 1 / l) : [0, 0, 0];
  },
  dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const XX = (a, b) => ({ R: mm(a.R, b.R), p: add(a.p, mv(a.R, b.p)) }),
  xp = (a, v) => add(a.p, mv(a.R, v)),
  inv = (a) => {
    const R = tr(a.R);
    return { R, p: mulS(mv(R, a.p), -1) };
  };
export function rot(k, a) {
  const n = len(k) || 1,
    x = k[0] / n,
    y = k[1] / n,
    z = k[2] / n,
    c = Math.cos(a),
    s = Math.sin(a),
    t = 1 - c;
  return [
    t * x * x + c,
    t * x * y - s * z,
    t * x * z + s * y,
    t * x * y + s * z,
    t * y * y + c,
    t * y * z - s * x,
    t * x * z - s * y,
    t * y * z + s * x,
    t * z * z + c,
  ];
}
const EX = [1, 0, 0],
  EY = [0, 1, 0],
  EZ = [0, 0, 1];
export const xyz = (o) => mm(mm(rot(EX, o[0]), rot(EY, o[1])), rot(EZ, o[2]));
const kid = (e, t) => {
    if (!e) return null;
    for (const c of e.children) if (c.tagName === t) return c;
    return null;
  },
  kidAny = (e, ...ts) => {
    for (const t of ts) {
      const k = kid(e, t);
      if (k) return k;
    }
    return null;
  },
  txt = (e, ...ts) => {
    const k = kidAny(e, ...ts);
    return k ? k.textContent.trim() : "";
  },
  vec = (s, d) => {
    const v = (s || "")
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
    return v.length && v.every(isFinite) ? v : d;
  },
  num = (s, d) => {
    const v = parseFloat(s);
    return isFinite(v) ? v : d;
  },
  last = (s) => (s || "").trim().split("/").pop(),
  yes = (s) => /true/i.test(s),
  objs = (e) => {
    const o = kid(e, "objects");
    return o ? [...o.children] : e ? [...e.children].filter((c) => c.tagName !== "groups" && c.tagName !== "defaults") : [];
  };

/* the curve through points that OpenSim calls SimmSpline: cubic pieces, straight outside the points */
export function simm(x, y) {
  const n = x.length,
    m = n - 1;
  if (n < 2) return () => y[0] || 0;
  if (n === 2) {
    const s = (y[1] - y[0]) / (x[1] - x[0]);
    return (v) => y[0] + s * (v - x[0]);
  }
  const b = Array(n).fill(0),
    c = Array(n).fill(0),
    d = Array(n).fill(0);
  d[0] = x[1] - x[0];
  c[1] = (y[1] - y[0]) / d[0];
  for (let i = 1; i < m; i++) {
    d[i] = x[i + 1] - x[i];
    b[i] = 2 * (d[i - 1] + d[i]);
    c[i + 1] = (y[i + 1] - y[i]) / d[i];
    c[i] = c[i + 1] - c[i];
  }
  b[0] = -d[0];
  b[m] = -d[m - 1];
  c[0] = 0;
  c[m] = 0;
  if (n > 3) {
    c[0] = c[2] / (x[3] - x[1]) - c[1] / (x[2] - x[0]);
    c[m] = c[m - 1] / (x[m] - x[m - 2]) - c[m - 2] / (x[m - 1] - x[m - 3]);
    c[0] = (c[0] * d[0] * d[0]) / (x[3] - x[0]);
    c[m] = (-c[m] * d[m - 1] * d[m - 1]) / (x[m] - x[m - 3]);
  }
  for (let i = 1; i < n; i++) {
    const t = d[i - 1] / b[i - 1];
    b[i] -= t * d[i - 1];
    c[i] -= t * c[i - 1];
  }
  c[m] /= b[m];
  for (let i = m - 1; i >= 0; i--) c[i] = (c[i] - d[i] * c[i + 1]) / b[i];
  b[m] = (y[m] - y[m - 1]) / d[m - 1] + d[m - 1] * (c[m - 1] + 2 * c[m]);
  for (let i = 0; i < m; i++) {
    b[i] = (y[i + 1] - y[i]) / d[i] - d[i] * (c[i + 1] + 2 * c[i]);
    d[i] = (c[i + 1] - c[i]) / d[i];
    c[i] *= 3;
  }
  c[m] *= 3;
  d[m] = d[m - 1];
  return (v) => {
    if (v <= x[0]) return y[0] + (v - x[0]) * b[0];
    if (v >= x[m]) return y[m] + (v - x[m]) * b[m];
    let i = 0;
    while (i < m - 1 && v > x[i + 1]) i++;
    const h = v - x[i];
    return y[i] + h * (b[i] + h * (c[i] + h * d[i]));
  };
}
const FT =
  /^(Constant|LinearFunction|PolynomialFunction|SimmSpline|NaturalCubicSpline|PiecewiseLinearFunction|PiecewiseConstantFunction|MultiplierFunction|Sine|StepFunction)$/;
/* what holds a function without being one */
const WRAP = /^(function|Function|coordinates|axis)$/;
function fn(e, note) {
  const t = e.tagName;
  if (t === "Constant") {
    const v = num(txt(e, "value"), 0);
    return () => v;
  }
  if (t === "LinearFunction") {
    const c = vec(txt(e, "coefficients"), [1, 0]);
    const f = (q) => {
      let s = c[c.length - 1];
      for (let i = 0; i < c.length - 1; i++) s += c[i] * (q[i] || 0);
      return s;
    };
    /* OpenSim asks only for the slope when it decides whether a coordinate is an angle, a length or coupled */
    f.lin = true;
    f.slope = c[0];
    return f;
  }
  if (t === "PolynomialFunction") {
    const c = vec(txt(e, "coefficients"), [0]);
    return (q) => c.reduce((s, k) => s * q[0] + k, 0);
  }
  if (t === "Sine") {
    const A = num(txt(e, "amplitude"), 1),
      w = num(txt(e, "omega"), 1),
      p = num(txt(e, "phase"), 0),
      o = num(txt(e, "offset"), 0);
    return (q) => A * Math.sin(w * q[0] + p) + o;
  }
  if (/Spline$/.test(t)) {
    const f = simm(vec(txt(e, "x"), [0]), vec(txt(e, "y"), [0]));
    return (q) => f(q[0]);
  }
  if (t === "PiecewiseConstantFunction") {
    /* step by step as OpenSim's PiecewiseConstantFunction::calcValue, also for a value that lies on a node */
    const x = vec(txt(e, "x"), [0, 1]),
      y = vec(txt(e, "y"), [0, 0]),
      n = x.length;
    return (q) => {
      const a = q[0];
      if (!(n > 1) || a <= x[0] + 1e-13) return y[0];
      if (a >= x[n - 1] - 1e-13) return y[n - 1];
      let i = 0,
        j = n,
        k = 0;
      for (let turn = 0; turn < 64; turn++) {
        k = (i + j) >> 1;
        if (a < x[k]) j = k;
        else if (a > x[k + 1]) i = k;
        else break;
      }
      return y[k];
    };
  }
  if (t === "PiecewiseLinearFunction") {
    const x = vec(txt(e, "x"), [0, 1]),
      y = vec(txt(e, "y"), [0, 0]);
    return (q) => {
      let i = 0;
      while (i < x.length - 2 && q[0] > x[i + 1]) i++;
      return y[i] + ((y[i + 1] - y[i]) * (q[0] - x[i])) / (x[i + 1] - x[i]);
    };
  }
  if (t === "StepFunction") {
    /* Simbody's Function::Step: a smooth step of the fifth degree between two values */
    const x0 = num(txt(e, "transition_start_time"), 0.99),
      x1 = num(txt(e, "transition_end_time"), 1.01),
      y0 = num(txt(e, "start_value"), 0),
      y1 = num(txt(e, "end_value"), 1);
    return (q) => {
      const u = Math.max(0, Math.min(1, (q[0] - x0) / (x1 - x0 || 1)));
      return y0 + (y1 - y0) * u * u * u * (10 + u * (-15 + 6 * u));
    };
  }
  if (t === "MultiplierFunction") {
    const k = num(txt(e, "scale"), 1),
      w = kid(e, "function"),
      f = (w && findFn(w, note)) || (() => 0);
    return (q) => k * f(q);
  }
  return unknown(t, note);
}
/* a function that this page cannot calculate is named in the notes; its value counts as 0 */
function unknown(t, note) {
  note("the function " + t + " is not known here; its value counts as 0");
  const f = () => 0;
  f.none = true;
  return f;
}
/* the function inside e, which may also stand in a holder called function. null: there is none */
const findFn = (e, note) => {
  for (const c of e.children) {
    if (FT.test(c.tagName)) return fn(c, note);
    if (c.tagName === "function" || c.tagName === "Function") {
      const g = c.children[0];
      if (g) return FT.test(g.tagName) ? fn(g, note) : unknown(g.tagName, note);
    } else if (!WRAP.test(c.tagName) && c.children.length) return unknown(c.tagName, note);
  }
  return null;
};
const NQ = {
    PinJoint: 1,
    UniversalJoint: 2,
    GimbalJoint: 3,
    BallJoint: 3,
    EllipsoidJoint: 3,
    PlanarJoint: 3,
    SliderJoint: 1,
    FreeJoint: 6,
    WeldJoint: 0,
    ScapulothoracicJoint: 4,
    ConstantCurvatureJoint: 3,
  },
  JT = /Joint$/;

export function readModel(text, Parser) {
  const D = new (Parser || DOMParser)().parseFromString(
    /* OpenSim's own XML reader lets things pass that a browser refuses, and files with them are in use: a comment that
       holds "--" (also a comment opened twice), a bare "&" in a text, control characters, and "::" in the name of a tag */
    text
      .replace(/^\uFEFF/, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g, "&amp;")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
      .replace(/(<\/?[A-Za-z]\w*)::/g, "$1_")
      .trimStart(),
    "text/xml",
  );
  if (D.getElementsByTagName("parsererror").length) throw new Error("This .osim file is damaged: the XML can't be read.");
  const M = D.getElementsByTagName("Model")[0];
  if (!M) throw new Error("This file holds no OpenSim model.");
  /* OpenSim also keeps bodies, joints and forces that were added one by one in a list called components */
  const loose = kid(M, "components") ? [...kid(M, "components").children] : [],
    inSet = (set) => [...(kid(M, set) ? objs(kid(M, set)) : []), ...loose],
    /* files written between OpenSim 3.3 and 4.0 name what a part is joined to in a connector */
    conn = (e, ...names) => {
      const c = kid(e, "connectors");
      if (c) for (const k of c.children) if (names.includes(k.getAttribute("name"))) return txt(k, "connectee_name");
      return "";
    };
  if (!inSet("BodySet").some((e) => e.tagName === "Body")) throw new Error("This file holds no OpenSim model.");
  const doc = D.getElementsByTagName("OpenSimDocument")[0],
    version = doc ? +doc.getAttribute("Version") || 0 : 0;
  /* OpenSim 4 does not open such a file either (Model.cpp: below 10901) */
  if (doc && version > 0 && version < 10901)
    throw new Error(
      "This model has the file format of OpenSim 1 (version " +
        version +
        "). OpenSim 4 does not open it either. Open it in OpenSim 3.3, save it again, and choose the new file here.",
    );
  const old =
    (version < 30500 && !kid(M, "JointSet") && !loose.some((e) => JT.test(e.tagName))) ||
    !!M.getElementsByTagName("parent_body")[0];
  const notes = [],
    note = (s) => {
      if (!notes.includes(s)) notes.push(s);
    },
    bodies = { ground: { n: "ground" } },
    coords = {},
    joints = [],
    frames = {},
    meshes = [],
    wraps = {},
    bodyEls = inSet("BodySet").filter((e) => e.tagName === "Body");
  for (const e of bodyEls)
    bodies[e.getAttribute("name")] = {
      n: e.getAttribute("name"),
      mass: num(txt(e, "mass"), 0),
      com: vec(txt(e, "mass_center"), [0, 0, 0]),
    };
  /* Frames that sit at a fixed place on a body. Each one is known by its whole path, as in OpenSim: the names of all the
     parts that hold it (/bodyset/b1/mount/probe), because two frames may share a name, and so may the parts that hold them. */
  const pathOf = (e) => {
    const p = [];
    for (let o = e; o && o !== M; o = o.parentNode) {
      const n = o.getAttribute && o.getAttribute("name");
      if (n) p.unshift(n);
    }
    return p;
  };
  /* the named part that holds e, as an element; null for the model itself */
  const holderOf = (e) => {
    let o = e.parentNode;
    while (o && o !== M && !o.getAttribute("name")) o = o.parentNode;
    return o && o !== M ? o : null;
  };
  const raw = [];
  for (const f of M.getElementsByTagName("PhysicalOffsetFrame"))
    raw.push({
      n: f.getAttribute("name"),
      e: f,
      owner: f.parentNode,
      path: pathOf(f),
      up: txt(f, "socket_parent", "socket_parent_frame") || conn(f, "parent", "parent_frame"),
      X: { R: xyz(vec(txt(f, "orientation"), [0, 0, 0])), p: vec(txt(f, "translation"), [0, 0, 0]) },
    });
  /* what a path names: one of the frames above, or a body ({body}). owner: a list of frames that is looked at first (the
     frames of a joint); not: a frame that is not meant (itself) */
  const pick = (s, owner, not) => {
    const seg = (s || "")
        .trim()
        .split("/")
        .filter((x) => x && x !== ".." && x !== "."),
      n = seg[seg.length - 1];
    if (!n) return null;
    let r = (owner && raw.find((f) => f.n === n && f.owner === owner && f !== not)) || null;
    if (!r) {
      /* of several frames with this name, the one whose own path ends like the path that was asked for */
      const like = (f) => {
          let k = 0;
          while (k < seg.length && k < f.path.length && f.path[f.path.length - 1 - k] === seg[seg.length - 1 - k]) k++;
          return k;
        },
        all = raw.filter((f) => f.n === n && f !== not).sort((a, b) => like(b) - like(a));
      if (all.length > 1 && like(all[0]) > 1) r = all[0];
      else if (bodies[n] && !(all.length && seg.length > 1 && like(all[0]) > 1)) return { body: n };
      else r = all[0] || null;
    }
    return r || (bodies[n] ? { body: n } : null);
  };
  /* where a frame sits: {body, X} */
  const seat = (r, depth = 0) => {
    if (r.fixed) return r.fixed;
    if (depth > 12) return null;
    let u = null;
    if (/(^|\/)\.\.$/.test(r.up.trim())) {
      /* a path that ends in ".." means the part that holds this one */
      const o = holderOf(r.e),
        h = o && raw.find((f) => f.e === o);
      u = !o
        ? { body: "ground", X: ID() }
        : h
          ? seat(h, depth + 1)
          : bodies[o.getAttribute("name")]
            ? { body: o.getAttribute("name"), X: ID() }
            : null;
    } else {
      const q = pick(r.up, r.owner, r);
      u = !q ? null : q.e ? seat(q, depth + 1) : { body: q.body, X: ID() };
    }
    return u ? { body: u.body, X: XX(u.X, r.X) } : null;
  };
  const resolve = (s, owner) => {
    const q = pick(s, owner);
    return !q ? null : q.e ? seat(q) : { body: q.body, X: ID() };
  };
  /* the frame or body that the socket of e names, where ".." is the part that holds e */
  const resolveUp = (e, path) => {
    if (!/(^|\/)\.\.$/.test((path || "").trim())) return resolve(path, e.parentNode);
    const o = holderOf(e),
      h = o && raw.find((f) => f.e === o);
    return !o
      ? { body: "ground", X: ID() }
      : h
        ? seat(h)
        : bodies[o.getAttribute("name")]
          ? { body: o.getAttribute("name"), X: ID() }
          : null;
  };
  /* frames that OpenSim builds from three marked points and an origin (StationDefinedFrame, new in OpenSim 4.5.2) */
  /* the points may be stations or markers (a marker is a station); two of them may share a name on different bodies, so the
     path decides here too */
  const points = [...M.getElementsByTagName("Station"), ...M.getElementsByTagName("Marker")].map((e) => ({
      e,
      n: e.getAttribute("name"),
      path: pathOf(e),
    })),
    station = (s) => {
      const seg = (s || "")
          .trim()
          .split("/")
          .filter((x) => x && x !== ".." && x !== "."),
        like = (x) => {
          let k = 0;
          while (k < seg.length && k < x.path.length && x.path[x.path.length - 1 - k] === seg[seg.length - 1 - k]) k++;
          return k;
        },
        all = points.filter((x) => x.n === seg[seg.length - 1]).sort((p, q) => like(q) - like(p));
      return all[0] ? all[0].e : null;
    };
  for (const f of M.getElementsByTagName("StationDefinedFrame")) {
    const P = ["point_a", "point_b", "point_c", "origin_point"].map((k) => {
        const e = station(txt(f, "socket_" + k)),
          r = e && resolveUp(e, txt(e, "socket_parent_frame"));
        return r ? { body: r.body, p: xp(r.X, vec(txt(e, "location"), [0, 0, 0])) } : null;
      }),
      name = f.getAttribute("name");
    if (P.some((x) => !x) || P.some((x) => x.body !== P[0].body)) {
      note("frame " + name + " could not be built from its stations");
      continue;
    }
    const dir = (t, d) => {
        const m = /^([+-]?)([xyz])$/i.exec((t || "").trim());
        return m ? { ax: "xyz".indexOf(m[2].toLowerCase()), sg: m[1] === "-" ? -1 : 1 } : d;
      },
      A = dir(txt(f, "ab_axis"), { ax: 0, sg: 1 });
    let N = dir(txt(f, "ab_x_ac_axis"), { ax: (A.ax + 1) % 3, sg: 1 });
    if (N.ax === A.ax) N = { ax: (A.ax + 1) % 3, sg: 1 };
    const T = { ax: 3 - A.ax - N.ax, sg: A.sg * N.sg * (N.ax === (A.ax + 1) % 3 ? 1 : -1) },
      ab = unit(sub(P[1].p, P[0].p)),
      n = unit(cross(ab, unit(sub(P[2].p, P[0].p)))),
      t = unit(cross(ab, n)),
      R = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    [
      [A, ab],
      [N, n],
      [T, t],
    ].forEach(([d, v]) => {
      for (let i = 0; i < 3; i++) R[3 * i + d.ax] = d.sg * v[i];
    });
    raw.push({ n: name, e: f, owner: f.parentNode, path: pathOf(f), up: "", fixed: { body: P[0].body, X: { R, p: P[3].p } } });
  }
  /* joints */
  /* kind: "rot" an angle, "trans" a length, "coupled" neither. OpenSim 4 works this out from the joint and does not use the
     motion_type that older files hold; said keeps what the file says, for a note where the two differ */
  const twice = [];
  const coord = (c, kind, J) => {
    const name = c.getAttribute("name");
    /* Two joints may each have a coordinate of the same name (OpenSim Creator calls the coordinates of every new joint rx, ry,
       rz). OpenSim tells them apart by their path, /jointset/joint/name. The first keeps its plain name here; a later one is
       known as joint/name, which is also how the columns of a states file name it. */
    let n = name;
    if (coords[n]) {
      n = J.n + "/" + name;
      twice.push(n);
    }
    J.own[name] = n;
    coords[n] = {
      n,
      v: num(txt(c, "default_value"), 0),
      range: vec(txt(c, "range"), [-Infinity, Infinity]),
      clamped: yes(txt(c, "clamped")),
      locked: yes(txt(c, "locked")),
      prescribed: yes(txt(c, "prescribed")),
      kind,
      rot: kind === "rot",
      turns: kind === "rot",
      said: txt(c, "motion_type").toLowerCase(),
    };
    return n;
  };
  const joint = (j, a, b) => {
    /* files older than OpenSim 4 can say that a joint runs the other way (Joint.cpp swaps the two frames) */
    if (version < 30514 && yes(txt(j, "reverse"))) [a, b] = [b, a];
    const J = { n: j.getAttribute("name"), type: j.tagName, a, b, q: [], own: {} },
      cs = kid(j, "coordinates") || kid(j, "CoordinateSet"),
      ce = cs ? (cs.tagName === "CoordinateSet" ? objs(cs) : [...cs.children]).filter((c) => c.tagName === "Coordinate") : [];
    if (J.type === "CustomJoint") {
      ce.forEach((c) => J.q.push(coord(c, "", J)));
      const st = kid(j, "SpatialTransform");
      J.ax = [];
      if (st)
        for (const e of st.children)
          if (e.tagName === "TransformAxis") {
            const c = txt(e, "coordinates")
                .split(/\s+/)
                .filter(Boolean)
                .map((x) => J.own[x] || x),
              f = findFn(e, note);
            J.ax.push({ c, k: vec(txt(e, "axis"), EX), f: f || (() => 0), has: !!f });
          }
      while (J.ax.length < 6) J.ax.push({ c: [], k: EX, f: () => 0 });
      /* as CustomJoint::constructCoordinates in OpenSim 4: a coordinate that turns or shifts one axis by its own value (slope 1
         or -1) is an angle or a length, the last such axis counts; with any other function it is coupled */
      for (const n of J.q) {
        let kind = "";
        J.ax.forEach((a, i) => {
          if (!a.has || !a.c.includes(n)) return;
          if (a.f.lin && Math.abs(a.f.slope) === 1) kind = i < 3 ? "rot" : "trans";
          else if (!kind) kind = "coupled";
        });
        coords[n].kind = kind;
        coords[n].rot = kind === "rot";
        /* for the unit of a curve: a coupled coordinate that only shifts, such as the pelvis of a scaled model, is a length too */
        const used = J.ax.map((a, i) => (a.has && a.c.includes(n) ? (i < 3 ? "r" : "t") : "")).join("");
        coords[n].shifts = used !== "" && !used.includes("r");
        /* a coupled coordinate that turns something is no pure angle, but it still tells how the body moves */
        coords[n].turns = kind === "rot" || (kind === "coupled" && used.includes("r"));
      }
    } else {
      if (!(J.type in NQ)) {
        note("joint type " + J.type + " is not known here; " + J.n + " is drawn stiff");
        J.type = "WeldJoint";
      }
      const rotOf = (i, t) => (t === "SliderJoint" ? false : t === "PlanarJoint" ? i === 0 : t === "FreeJoint" ? i < 3 : true);
      ce.forEach((c, i) => J.q.push(coord(c, rotOf(i, J.type) ? "rot" : "trans", J)));
      if (J.type === "EllipsoidJoint") J.radii = vec(txt(j, "radii_x_y_z"), [0, 0, 0]);
      if (J.type === "ConstantCurvatureJoint") {
        J.neutral = vec(txt(j, "neutral_angle_x_z_y"), [0, 0, 0]);
        J.len = num(txt(j, "length"), 1);
      }
      if (J.type === "ScapulothoracicJoint") {
        J.radii = vec(txt(j, "thoracic_ellipsoid_radii_x_y_z"), [0, 0, 0]);
        J.wo = vec(txt(j, "scapula_winging_axis_origin"), [0, 0]);
        J.wd = num(txt(j, "scapula_winging_axis_direction"), 0);
      }
    }
    joints.push(J);
  };
  if (old)
    for (const e of bodyEls) {
      const w = kid(e, "Joint"),
        j = w && [...w.children].find((c) => JT.test(c.tagName));
      if (!j) continue;
      const X = (l, o) => ({ R: xyz(vec(txt(j, o), [0, 0, 0])), p: vec(txt(j, l), [0, 0, 0]) });
      joint(
        j,
        { body: txt(j, "parent_body"), X: X("location_in_parent", "orientation_in_parent") },
        { body: e.getAttribute("name"), X: X("location", "orientation") },
      );
    }
  else
    for (const j of inSet("JointSet")) {
      if (!JT.test(j.tagName)) continue;
      const F = kid(j, "frames"),
        side = (t, c, loc, ori) => {
          const r = resolve(txt(j, t) || conn(j, ...c), F);
          if (!r) return (note("frame of joint " + j.getAttribute("name") + " not found"), { body: "ground", X: ID() });
          return kid(j, loc) || kid(j, ori)
            ? { body: r.body, X: XX(r.X, { R: xyz(vec(txt(j, ori), [0, 0, 0])), p: vec(txt(j, loc), [0, 0, 0]) }) }
            : r;
        };
      joint(
        j,
        side("socket_parent_frame", ["parent_frame", "parent_body"], "location_in_parent", "orientation_in_parent"),
        side("socket_child_frame", ["child_frame", "child_body"], "location_in_child", "orientation_in_child"),
      );
    }
  joints.forEach((J) => {
    J.bi = inv(J.b.X);
  });
  const order = [],
    have = new Set(["ground"]);
  let todo = joints.slice(),
    n = -1;
  while (todo.length && todo.length !== n) {
    n = todo.length;
    todo = todo.filter((J) => {
      const pa = have.has(J.a.body),
        ch = have.has(J.b.body);
      /* both bodies have their place already: a ring of bodies, which OpenSim closes by a constraint */
      if (pa && ch) {
        note("the joint " + J.n + " closes a ring of bodies; it is not used here, the bodies follow the other joints");
        return false;
      }
      if (!pa && !ch) return true;
      /* written from the far body to the near one: the joint is the same, the body tree runs through it backwards.
         Here a is always the nearer body, and back says that the joint's own motion has to be turned round */
      if (!pa) {
        [J.a, J.b] = [J.b, J.a];
        J.bi = inv(J.b.X);
        J.back = true;
      }
      have.add(J.b.body);
      order.push(J);
      return false;
    });
  }
  if (todo.length) note(todo.length + (todo.length === 1 ? " joint" : " joints") + " could not be connected to the ground");
  /* a body that no joint holds: OpenSim adds a free joint to the ground, called free_ and the body's name (Model.cpp) */
  {
    const held = new Set(joints.flatMap((J) => [J.a.body, J.b.body])),
      loose = Object.keys(bodies).filter((b) => b !== "ground" && !held.has(b));
    for (const b of loose) {
      const J = {
        n: "free_" + b,
        type: "FreeJoint",
        a: { body: "ground", X: ID() },
        b: { body: b, X: ID() },
        q: [],
        own: {},
        bi: ID(),
      };
      for (let i = 0; i < 6; i++) {
        const n = J.n + "_coord_" + i,
          kind = i < 3 ? "rot" : "trans";
        coords[n] = {
          n,
          v: 0,
          range: [-Infinity, Infinity],
          clamped: false,
          locked: false,
          prescribed: false,
          kind,
          rot: i < 3,
          turns: i < 3,
          said: "",
        };
        J.own[n] = n;
        J.q.push(n);
      }
      joints.push(J);
      order.push(J);
    }
    if (loose.length)
      note(
        (loose.length === 1 ? "the body " + loose[0] + " has no joint" : loose.length + " bodies have no joint") +
          "; as in OpenSim, " +
          (loose.length === 1 ? "it floats" : "they float") +
          " (a free joint to the ground, called free_ and the name of the body)",
      );
  }
  if (twice.length)
    note(
      (twice.length === 1
        ? "one coordinate shares its name with a coordinate of another joint; it is known here as " + twice[0]
        : twice.length +
          " coordinates share their names with coordinates of other joints; they are known here as " +
          twice.join(", ")) +
        ". A motion file has to name " +
        (twice.length === 1 ? "it by its path" : "them by their paths") +
        " (/jointset/" +
        twice[0] +
        "/value)",
    );
  /* OpenSim moves a prescribed coordinate by a function of time, whatever a motion file says */
  {
    const pres = Object.values(coords)
      .filter((c) => c.prescribed)
      .map((c) => c.n);
    if (pres.length)
      note(
        (pres.length === 1 ? "the coordinate " : "the coordinates ") +
          pres.slice(0, 4).join(", ") +
          (pres.length > 4 ? " and " + (pres.length - 4) + " more" : "") +
          (pres.length === 1 ? " follows" : " follow") +
          " a function of time in the model (prescribed). Here the values come from the motion file, or from the model's default where the file has none",
      );
  }
  /* where a file older than OpenSim 4 calls a coordinate an angle and the joint says otherwise */
  {
    const word = { rot: "an angle", trans: "a length", coupled: "coupled", "": "undefined" },
      odd = Object.values(coords).filter((c) => c.said && /rot/.test(c.said) !== c.rot);
    const by = {};
    for (const c of odd) (by[c.said + ">" + c.kind] = by[c.said + ">" + c.kind] || []).push(c.n);
    for (const k in by) {
      const [said, kind] = k.split(">");
      note(
        "the file calls " +
          by[k].slice(0, 4).join(", ") +
          (by[k].length > 4 ? " and " + (by[k].length - 4) + " more" : "") +
          " " +
          said +
          "; from the joint OpenSim 4 works out " +
          word[kind] +
          ", and this page follows it. In a motion in degrees " +
          (kind === "rot" ? "these values are converted" : "these values are not converted") +
          " (OpenSim 3 did it the other way)",
      );
    }
  }
  /* coordinates that follow another one, such as the kneecap */
  const couplers = [],
    CS = inSet("ConstraintSet");
  if (CS.length)
    for (const c of CS)
      if (c.tagName === "CoordinateCouplerConstraint" && !yes(txt(c, "isDisabled")) && !/false/i.test(txt(c, "isEnforced"))) {
        const w = kid(c, "coupled_coordinates_function"),
          f = w && findFn(w, note),
          d = txt(c, "dependent_coordinate_name");
        if (f && f.none && coords[d]) note("the coordinate " + d + " follows such a function; it keeps its own value here");
        else if (f && coords[d])
          couplers.push({
            d,
            i: txt(c, "independent_coordinate_names").split(/\s+/).filter(Boolean),
            f,
            k: num(txt(c, "scale_factor"), 1),
          });
      }
  /* bones and simple shapes */
  const pushMesh = (at, X, g, k = [1, 1, 1]) => {
    const t = g.tagName,
      s = vec(txt(g, "scale_factors"), [1, 1, 1]).map((v, i) => v * k[i]),
      ap = kid(g, "Appearance"),
      vis = !/false/i.test(ap ? txt(ap, "visible") : ""),
      op = ap ? num(txt(ap, "opacity"), 1) : 1,
      o = { body: at, X, s, vis: vis && op > 0.02 };
    if (t === "Mesh" || t === "DisplayGeometry") {
      o.file = last(txt(g, "mesh_file", "geometry_file").replace(/\\/g, "/"));
      if (t === "DisplayGeometry") {
        const T = vec(txt(g, "transform"), [0, 0, 0, 0, 0, 0]);
        o.X = XX(X, { R: xyz(T.slice(0, 3)), p: T.slice(3) });
        o.vis = txt(g, "display_preference") !== "0";
      }
      if (!o.file || /^unassigned$/i.test(o.file)) return;
    } else if (t === "Sphere") {
      o.prim = "sphere";
      o.s = mulS(o.s, num(txt(g, "radius"), 0.01));
    } else if (t === "Ellipsoid") {
      const r = vec(txt(g, "radii"), [0.01, 0.01, 0.01]);
      o.prim = "sphere";
      o.s = o.s.map((v, i) => v * r[i]);
    } else if (t === "Brick") {
      const r = vec(txt(g, "half_lengths"), [0.01, 0.01, 0.01]);
      o.prim = "brick";
      o.s = o.s.map((v, i) => v * r[i]);
    } else if (t === "Cylinder") {
      const r = num(txt(g, "radius"), 0.01),
        h = num(txt(g, "half_height"), 0.01);
      o.prim = "cylinder";
      o.s = [o.s[0] * r, o.s[1] * h, o.s[2] * r];
    } else return;
    meshes.push(o);
  };
  const attached = (e, at, X) => {
    const ag = kid(e, "attached_geometry");
    if (ag) for (const g of ag.children) pushMesh(at, X, g);
    const vo = kid(e, "VisibleObject");
    if (vo) {
      const k = vec(txt(vo, "scale_factors"), [1, 1, 1]),
        T = vec(txt(vo, "transform"), [0, 0, 0, 0, 0, 0]),
        Y = XX(X, { R: xyz(T.slice(0, 3)), p: T.slice(3) }),
        gs = kid(vo, "GeometrySet");
      if (gs) for (const g of objs(gs)) pushMesh(at, Y, g, k);
      const gf = txt(vo, "geometry_files");
      if (gf && !/unassigned/i.test(gf))
        for (const f of gf.split(/\s+/).filter(Boolean)) meshes.push({ body: at, X: Y, s: k, file: last(f), vis: true });
    }
  };
  for (const e of bodyEls) attached(e, e.getAttribute("name"), ID());
  const gr = kid(M, "Ground");
  if (gr) attached(gr, "ground", ID());
  for (const f of raw) {
    const r = seat(f);
    if (r) attached(f.e, r.body, r.X);
  }
  /* the shapes that muscles run around */
  const quad = (s) => {
    const m = /^([+-]?)([xyz])$/i.exec((s || "").trim());
    return m ? { ax: "xyz".indexOf(m[2].toLowerCase()), sg: m[1] === "-" ? -1 : 1 } : { ax: 0, sg: 0 };
  };
  const wrapSet = (e, at, X0) => {
    const w = kid(e, "WrapObjectSet");
    if (w)
      for (const o of objs(w)) {
        const q = quad(txt(o, "quadrant")),
          r = {
            n: o.getAttribute("name"),
            type: o.tagName,
            body: at,
            X: XX(X0, { R: xyz(vec(txt(o, "xyz_body_rotation"), [0, 0, 0])), p: vec(txt(o, "translation"), [0, 0, 0]) }),
            active: !/false/i.test(txt(o, "active")),
            ax: q.ax,
            sg: q.sg,
            r: num(txt(o, "radius"), 0),
            L: num(txt(o, "length"), 0),
            ri: num(txt(o, "inner_radius"), 0),
            ro: num(txt(o, "outer_radius"), 0),
            dim: vec(txt(o, "dimensions"), [0, 0, 0]),
          };
        wraps[r.n] = r;
      }
  };
  for (const e of bodyEls) wrapSet(e, e.getAttribute("name"), ID());
  if (gr) wrapSet(gr, "ground", ID());
  /* a frame on a body can hold such shapes too (OpenSim Creator puts them there) */
  for (const f of raw) {
    const r = seat(f);
    if (r) wrapSet(f.e, r.body, r.X);
  }
  /* muscles and other things that pull along a path */
  const where = (e) => {
    const s = txt(e, "socket_parent_frame", "body", "socket_body") || conn(e, "parent_frame");
    return resolve(s) || { body: last(s), X: ID() };
  };
  const readPath = (g) => {
    const pts = [];
    for (const p of objs(kid(g, "PathPointSet"))) {
      const f = where(p),
        P = { n: p.getAttribute("name"), body: f.body, X: f.X, l: vec(txt(p, "location"), [0, 0, 0]) };
      if (!bodies[P.body]) continue;
      if (p.tagName === "ConditionalPathPoint") {
        P.on = vec(txt(p, "range"), [-Infinity, Infinity]);
        P.c = last(txt(p, "socket_coordinate", "coordinate"));
      }
      if (p.tagName === "MovingPathPoint") {
        P.mv = ["x", "y", "z"].map((a) => {
          const w = kid(p, a + "_location"),
            f = w && findFn(w, note);
          if (f && f.none) note("the path point " + P.n + " moves by such a function; it stays at its fixed place here");
          return f && !f.none ? { f, c: last(txt(p, "socket_" + a + "_coordinate", a + "_coordinate")) } : null;
        });
      }
      pts.push(P);
    }
    const ws = [];
    for (const w of objs(kid(g, "PathWrapSet"))) {
      const o = wraps[last(txt(w, "wrap_object"))],
        r = vec(txt(w, "range"), [-1, -1]);
      if (o) {
        if (o.active && !/^Wrap(Cylinder|Sphere|Ellipsoid|Torus)$/.test(o.type))
          note("the shape " + o.n + " (" + o.type + ") is not known here; paths that run over it are drawn without it");
        ws.push({ o, a: r[0], b: r[1], me: txt(w, "method").toLowerCase() });
      }
    }
    return { pts, ws };
  };
  const muscles = [],
    bands = [],
    bare = [],
    FS = inSet("ForceSet");
  if (FS.length)
    for (const e of FS) {
      const g = e.getElementsByTagName("GeometryPath")[0],
        F = txt(e, "max_isometric_force"),
        off = yes(txt(e, "isDisabled")) || /false/i.test(txt(e, "appliesForce"));
      /* a muscle by its kind. A file need not hold the values that OpenSim has a default for (OpenSim Creator leaves them
         out); then the defaults of Muscle.cpp count: 1000 N, fibre 0.1 m, tendon 0.2 m, pennation 0 */
      const isMuscle = /Muscle/.test(e.tagName) || !!F;
      if (!g) {
        if (isMuscle) note("muscle " + e.getAttribute("name") + " has no drawn path (its path is a formula)");
        continue;
      }
      const P = readPath(g);
      if (P.pts.length < 2) continue;
      const o = { n: e.getAttribute("name"), type: e.tagName, ...P, off };
      if (isMuscle) {
        const lo = txt(e, "optimal_fiber_length"),
          lt = txt(e, "tendon_slack_length");
        o.F = num(F, 1000);
        o.lo = num(lo, 0.1);
        o.lt = num(lt, 0.2);
        o.al = num(txt(e, "pennation_angle_at_optimal", "pennation_angle"), 0);
        if (!F || !lo || !lt) bare.push(o.n);
        muscles.push(o);
      } else bands.push(o);
    }
  if (bare.length)
    note(
      (bare.length === 1 ? "the muscle " + bare[0] + " gives" : bare.length + " muscles give") +
        " no largest force, fibre length or tendon length in this file; the default values of OpenSim count for " +
        (bare.length === 1 ? "it" : "them") +
        " (1000 N, 0.1 m, 0.2 m)",
    );
  const markers = [],
    MS = kid(M, "MarkerSet");
  if (MS)
    for (const m of objs(MS)) {
      const f = where(m);
      if (bodies[f.body])
        markers.push({
          n: m.getAttribute("name"),
          body: f.body,
          p: xp(f.X, vec(txt(m, "location"), [0, 0, 0])),
          fixed: yes(txt(m, "fixed")),
        });
    }
  /* OpenSim leaves a muscle that is switched off out of its calculations; it is still part of the body */
  {
    const out = muscles.filter((m) => m.off).length;
    if (out)
      note(
        out +
          (out === 1 ? " muscle is" : " muscles are") +
          " switched off in the model (appliesForce is false). " +
          (out === 1 ? "It is" : "They are") +
          " drawn like the others",
      );
  }
  const turn = upright(txt(M, "gravity"));
  if (turn)
    note(
      "In this model the vertical is not the y axis: its gravity points along " +
        txt(M, "gravity").trim().split(/\s+/).map((x) => +(+x).toFixed(2)).join(", ") +
        ". The picture is turned so that up is up",
    );
  return {
    turn,
    name: M.getAttribute("name") || "model",
    version,
    credits: txt(M, "credits"),
    bodies,
    coords,
    joints: order,
    couplers,
    meshes,
    wraps,
    muscles,
    bands,
    markers,
    notes,
    /* older files give the ground a mass too; it is no part of the body */
    mass: Object.values(bodies).reduce((s, b) => s + (b.n === "ground" ? 0 : b.mass || 0), 0),
  };
}

/* The page draws y upwards, as most models do. Some have z or x as their vertical; only the gravity of the model says so.
   Gives the rotation of the lab that brings "against gravity" to y, or null if y is the vertical (within 25 degrees, a
   choice of this page: a tilted gravity is also used for slopes) or if there is no gravity. */
export function upright(text) {
  const g = (text || "").trim().split(/\s+/).map(Number);
  if (g.length !== 3 || !g.every(isFinite) || len(g) < 0.5) return null;
  const u = unit(mulS(g, -1));
  if (u[1] > Math.cos((25 * Math.PI) / 180)) return null;
  const a = cross(u, [0, 1, 0]);
  return (len(a) < 1e-9 ? rot([1, 0, 0], Math.PI) : rot(unit(a), Math.acos(Math.max(-1, Math.min(1, u[1]))))).map((x) =>
    Math.abs(x) < 1e-12 ? 0 : x,
  );
}

/* values of all coordinates: what the motion gives, else the model's default; coupled ones are always calculated */
/* radians or metres: how far a file may be from the value of a locked coordinate and still be believed */
export const LOCK = 0.02;
export function values(M, q) {
  const v = {};
  /* a locked coordinate keeps the value of the model, whatever a file says: Coordinate::setValue in OpenSim changes nothing
     there. OpenSim holds the lock only as exactly as it solves its constraints, and writes that value into its files; so a
     value within LOCK of the model's is taken from the file (the width is a choice of this page) */
  for (const n in M.coords) {
    const c = M.coords[n];
    v[n] = q && n in q && isFinite(q[n]) && (!c.locked || Math.abs(q[n] - c.v) <= LOCK) ? q[n] : c.v;
  }
  for (const c of M.couplers) v[c.d] = c.k * c.f(c.i.map((n) => v[n]));
  return v;
}
export function place(M, v) {
  const B = { ground: M.turn ? { R: M.turn, p: [0, 0, 0] } : ID() };
  for (const J of M.joints) {
    let R = [1, 0, 0, 0, 1, 0, 0, 0, 1],
      p = [0, 0, 0];
    const c = J.q.map((n) => v[n]),
      t = J.type;
    if (t === "CustomJoint") {
      for (let i = 0; i < 3; i++) {
        const a = J.ax[i],
          x = a.f(a.c.map((n) => v[n]));
        if (x) R = mm(R, rot(a.k, x));
      }
      for (let i = 3; i < 6; i++) {
        const a = J.ax[i],
          x = a.f(a.c.map((n) => v[n])),
          k = unit(a.k);
        p = [p[0] + k[0] * x, p[1] + k[1] * x, p[2] + k[2] * x];
      }
    } else if (t === "PinJoint") R = rot(EZ, c[0]);
    else if (t === "UniversalJoint") R = mm(rot(EX, c[0]), rot(EY, c[1]));
    else if (t === "GimbalJoint" || t === "BallJoint") R = xyz(c);
    else if (t === "EllipsoidJoint") {
      R = xyz(c);
      p = [J.radii[0] * R[2], J.radii[1] * R[5], J.radii[2] * R[8]];
    } else if (t === "ScapulothoracicJoint") {
      /* as OpenSim's ScapulothoracicJoint builds it: the shoulder blade glides on an ellipsoid (abduction, elevation, upward rotation), then tilts about the winging axis */
      const E = xyz(c),
        Z = { R: rot(EZ, Math.PI / 2), p: [0, 0, 0] },
        Xe = { R: E, p: [J.radii[1] * E[2], J.radii[0] * E[5], J.radii[2] * E[8]] },
        o = [J.wo[0], J.wo[1] || 0, 0],
        Rw = rot([-Math.sin(J.wd), Math.cos(J.wd), 0], c[3]),
        X = XX(XX(XX(Z, Xe), inv(Z)), { R: Rw, p: sub(o, mv(Rw, o)) });
      R = X.R;
      p = X.p;
    } else if (t === "ConstantCurvatureJoint") {
      /* ConstantCurvatureJoint.cpp (clamp, eulerXZYToMatrix, getTransform): three angles about X, Z and Y, added to the
         neutral angles and held within pi/2 - 0.01; the body sits at the end of an arc of the joint's length */
      const bound = Math.PI / 2 - 0.01,
        a = c.map((x, i) => Math.max(-bound, Math.min(bound, x + J.neutral[i]))),
        cx = Math.cos(a[0]),
        sx = Math.sin(a[0]),
        cz = Math.cos(a[1]),
        sz = Math.sin(a[1]),
        cy = Math.cos(a[2]),
        sy = Math.sin(a[2]),
        lin = [-sz, cx * cz, cz * sx],
        sinT = Math.sqrt(lin[0] * lin[0] + lin[2] * lin[2]),
        d = J.len;
      R = [
        cy * cz,
        -sz,
        cz * sy,
        sx * sy + cx * cy * sz,
        cx * cz,
        -cy * sx + cx * sy * sz,
        -cx * sy + cy * sx * sz,
        cz * sx,
        cx * cy + sx * sy * sz,
      ];
      if (sinT < 0.001 || sinT > 0.999) p = [R[1] * d, R[4] * d, R[7] * d];
      else {
        const th = Math.asin(sinT),
          r = d / th,
          h = r - r * Math.cos(th);
        p = [h * (lin[0] / sinT), r * sinT, h * (lin[2] / sinT)];
      }
    } else if (t === "PlanarJoint") {
      R = rot(EZ, c[0]);
      p = [c[1], c[2], 0];
    } else if (t === "SliderJoint") p = [c[0], 0, 0];
    else if (t === "FreeJoint") {
      R = xyz(c);
      p = c.slice(3);
    }
    B[J.b.body] = XX(XX(XX(B[J.a.body], J.a.X), J.back ? inv({ R, p }) : { R, p }), J.bi);
  }
  return B;
}

/* ---- wrapping. Codes as in OpenSim: 0 no wrap, 1 inside, 2 wrapped, 3 must wrap */
const SG = (x) => (x >= 0 ? 1 : -1),
  rz = (v, a) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    return [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]];
  };
function lineAxis(P, Q) {
  const dx = Q[0] - P[0],
    dy = Q[1] - P[1],
    a = dx * dx + dy * dy;
  if (a < 1e-18) return null;
  const t = -(P[0] * dx + P[1] * dy) / a;
  return { t, x: P[0] + t * dx, y: P[1] + t * dy, z: P[2] + t * (Q[2] - P[2]) };
}
function wrapCylinder(o, P, Q, single) {
  const r = o.r,
    rr = r * r,
    ax = o.ax,
    sg = o.sg,
    dP = Math.hypot(P[0], P[1]),
    dQ = Math.hypot(Q[0], Q[1]);
  if (dP * dP < rr || dQ * dQ < rr) return { c: 1 };
  const m = lineAxis(P, Q);
  let code = 2;
  const hit = m && m.x * m.x + m.y * m.y < rr && m.t > 0 && m.t < 1,
    near = m ? [m.x, m.y, m.z] : P;
  if (!sg) {
    if (hit) code = 3;
    else return { c: 0 };
  }
  const tang = (A, d) => {
    const e = rr / d,
      h = Math.sqrt(Math.max(0, rr - e * e)),
      ux = A[0] / d,
      uy = A[1] / d;
    return [
      [e * ux - h * uy, e * uy + h * ux, A[2]],
      [e * ux + h * uy, e * uy - h * ux, A[2]],
    ];
  };
  const [r1a, r1b] = tang(P, dP),
    [r2a, r2b] = tang(Q, dQ),
    d2 = (u, w) => (u[0] * w[0] + u[1] * w[1]) / rr,
    ac = (x) => Math.acos(Math.max(-1, Math.min(1, x)));
  let r1,
    r2,
    far = false,
    long = false;
  if (sg) {
    if (SG(P[ax]) === sg || SG(Q[ax]) === sg) {
      if (hit) code = 3;
      else if (SG(P[ax]) !== SG(Q[ax]) && SG(near[ax]) !== sg) code = 2;
      else return { c: 0 };
    }
    const al = ac(d2(r1a, r2b)),
      be = ac(d2(r1b, r2a)),
      A = () => {
        r1 = r1a;
        r2 = r2b;
        far = al > be;
      },
      B = () => {
        r1 = r1b;
        r2 = r2a;
        far = !(al > be);
      },
      s1a = SG(r1a[ax]) === sg,
      s1b = SG(r1b[ax]) === sg,
      s2a = SG(r2a[ax]) === sg,
      s2b = SG(r2b[ax]) === sg;
    if (s1a && s1b) {
      s2a ? B() : A();
    } else if (s1a) A();
    else if (s1b) B();
    else if (s2a) B();
    else if (s2b) A();
    else {
      al > be ? A() : B();
      far = true;
    }
    const u = [r1[0] - P[0] + r2[0] - Q[0], r1[1] - P[1] + r2[1] - Q[1]],
      w = [r1[0] + r2[0], r1[1] + r2[1]];
    if (u[0] * w[0] + u[1] * w[1] < 0) long = true;
  } else {
    const c = [
        [r1a, r2a],
        [r1a, r2b],
        [r1b, r2a],
        [r1b, r2b],
      ].map((p) => d2(p[0], p[1])),
      i = c[0] > c[1] && c[0] > c[2] && c[0] > c[3] ? 0 : c[1] > c[2] && c[1] > c[3] ? 1 : c[2] > c[3] ? 2 : 3;
    [r1, r2] = [
      [r1a, r2a],
      [r1a, r2b],
      [r1b, r2a],
      [r1b, r2b],
    ][i];
  }
  r1 = r1.slice();
  r2 = r2.slice();
  /* where the path leaves and meets the cylinder along its length: the plane through both points and the top of the bend */
  const t = dP / (dP + dQ),
    mp = [0, 1, 2].map((i) => P[i] + t * (Q[i] - P[i])),
    as = [0, 0, mp[2]],
    nn = unit(cross(unit(sub(P, as)), unit(sub(Q, as)))),
    v1 = unit(cross(EZ, nn)),
    v2 = unit(cross(nn, EZ)),
    a1 = add(as, mulS(v1, r)),
    a2 = add(as, mulS(v2, r)),
    D1 = dist(mp, a1),
    D2 = dist(mp, a2),
    apex = far ? (D1 < D2 ? a2 : a1) : D1 < D2 ? a1 : a2,
    pn = unit(cross(unit(sub(P, apex)), unit(sub(Q, apex))));
  const d = -dot(P, pn),
    zAt = (R) => (Math.abs(pn[2]) > 1e-9 ? -(d + pn[0] * R[0] + pn[1] * R[1]) / pn[2] : null),
    dz = Math.abs(Q[2] - P[2]),
    z1 = zAt(r1),
    z2 = zAt(r2);
  if (z1 !== null && Math.abs(z1 - r1[2]) <= 10 && Math.abs(z1 - Q[2]) < dz) r1[2] = z1;
  if (z2 !== null && Math.abs(z2 - r2[2]) <= 10 && Math.abs(z2 - P[2]) < dz) r2[2] = z2;
  const h = o.L / 2;
  if ((r1[2] < -h || r1[2] > h) && (r2[2] < -h || r2[2] > h)) return { c: 0 };
  let th = Math.atan2(r1[0] * r2[1] - r1[1] * r2[0], r1[0] * r2[0] + r1[1] * r2[1]);
  if (long) th = 2 * Math.PI - th;
  const sn = long ? -1 : 1;
  if (!single) {
    const s1 = Math.hypot(r1[0] - P[0], r1[1] - P[1]),
      s2 = Math.hypot(r2[0] - Q[0], r2[1] - Q[1]),
      s = s1 + Math.abs(r * th) + s2;
    r1[2] = P[2] + ((Q[2] - P[2]) * s1) / s;
    r2[2] = P[2] + ((Q[2] - P[2]) * (s1 + Math.abs(r * th))) / s;
  }
  const L = Math.hypot(r * th, r2[2] - r1[2]),
    n = Math.max(1, Math.ceil(Math.abs(th) / 0.16)),
    arc = [];
  for (let i = 1; i < n; i++) {
    const k = i / n,
      p = rz(r1, sn * k * th);
    p[2] = r1[2] + k * (r2[2] - r1[2]);
    arc.push(p);
  }
  return { c: code, r1, r2, L, arc };
}
function wrapSphere(o, P, Q) {
  const r = o.r,
    ax = o.ax,
    sg = o.sg,
    lP = len(P),
    lQ = len(Q);
  if (lP < r || lQ < r) return { c: 1 };
  const ri = sub(P, Q),
    a = dot(ri, ri),
    b = 2 * dot(Q, ri),
    c = dot(Q, Q) - r * r,
    disc = b * b - 4 * a * c;
  if (disc < 0) return { c: 0 };
  const l1 = (-b + Math.sqrt(disc)) / 2 / a,
    l2 = (-b - Math.sqrt(disc)) / 2 / a;
  if (!(l1 > 0 && l1 < 1 && l2 > 0 && l2 < 1)) return { c: 0 };
  const n = unit(cross(unit(ri), unit(Q)));
  if (len(n) < 0.5) return { c: 0 };
  const tang = (A, l) => {
      const y = mulS(A, -1 / l),
        e = Math.asin(r / l),
        k = l * Math.cos(e);
      return [add(A, mulS(mv(rot(n, e), y), k)), add(A, mulS(mv(rot(n, -e), y), k))];
    },
    T1 = tang(P, lP),
    T2 = tang(Q, lQ);
  let best = null;
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      const k = dot(T1[i], T2[j]);
      if (!best || k > best.k) best = { k, i, j };
    }
  let r1 = T1[best.i],
    r2 = T2[best.j],
    code = 2,
    long = false;
  if (sg && (SG(P[ax]) !== sg || SG(Q[ax]) !== sg)) {
    const w = [0, 0, 0];
    w[ax] = sg;
    const s = unit(add(mulS(P, -1), mulS(Q, -1))),
      i = dot(T1[0], s) > dot(T1[1], s) ? 0 : 1,
      j = dot(T2[0], s) > dot(T2[1], s) ? 0 : 1;
    r1 = T1[i];
    r2 = T2[j];
    if (dot(add(sub(r1, P), sub(r2, Q)), w) < 0) {
      r1 = T1[1 - i];
      r2 = T2[1 - j];
    }
    if (dot(add(r1, r2), add(sub(r1, P), sub(r2, Q))) < 0) long = true;
  }
  let an = Math.acos(Math.max(-1, Math.min(1, dot(r1, r2) / r / r)));
  const k = unit(cross(r1, r2));
  if (long) an = -(2 * Math.PI - an);
  const m = Math.max(1, Math.ceil(Math.abs(an) / 0.16)),
    arc = [];
  for (let i = 1; i < m; i++) arc.push(mv(rot(k, (an * i) / m), r1));
  return { c: code, r1, r2, L: Math.abs(r * an), arc };
}
/* an ellipsoid is treated as a sphere in stretched space: close to OpenSim's way, not the same */
/* an ellipsoid, step by step as in OpenSim's WrapEllipsoid (wrapLine, calcTangentPoint, CalcDistanceOnEllipsoid,
   findClosestPoint, closestPointToEllipse), so that a muscle takes the same way here as in OpenSim */
const MU_MIN = 0.7073,
  MU_MAX = 0.9,
  FAN = 300,
  SV_BLEND = 0.3,
  ROUND = 2e-13,
  uz = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return l >= 2.220446049250313e-16 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 0, 0];
  };
function nearEllipse(a, b, u, v) {
  const a2 = a * a,
    b2 = b * b,
    nx = Math.abs(u) <= ROUND,
    ny = Math.abs(v) <= ROUND;
  if (nx && ny) return a < b ? [u < 0 ? -a : a, v] : [u, v < 0 ? -b : b];
  if (nx) {
    if (a >= b || Math.abs(v) >= b - a2 / b) return [u, v >= 0 ? b : -b];
    const y = (b2 * v) / (b2 - a2);
    return [a * Math.sqrt(Math.abs(1 - (y / b) * (y / b))), y];
  }
  if (ny) {
    if (b >= a || Math.abs(u) >= a - b2 / a) return [u >= 0 ? a : -a, v];
    const x = (a2 * u) / (a2 - b2);
    return [x, b * Math.sqrt(Math.abs(1 - (x / a) * (x / a)))];
  }
  let t = (u / a) * (u / a) + (v / b) * (v / b) < 1 ? 0 : Math.max(a, b) * Math.sqrt(u * u + v * v),
    P = 1,
    Q = 1;
  for (let i = 0; i < 64; i++) {
    P = t + a2;
    Q = t + b2;
    const f = P * P * Q * Q - a2 * u * u * Q * Q - b2 * v * v * P * P;
    if (Math.abs(f) < 1e-9) break;
    t -= f / (2 * (P * Q * (P + Q) - a2 * u * u * Q - b2 * v * v * P));
  }
  return [(a2 * u) / P, (b2 * v) / Q];
}
function nearEllipsoid(d, p, axis = -1) {
  const [a, b, c] = d,
    [u, v, w] = p;
  if (axis < 0) {
    let min = Infinity;
    for (let i = 0; i < 3; i++)
      if (Math.abs(p[i]) <= ROUND) {
        const sum = d[0] + d[1] + d[2] - d[i];
        if (min > sum) {
          axis = i;
          min = sum;
        }
      }
  }
  if (axis === 0) {
    const r = nearEllipse(b, c, v, w);
    return [u, r[0], r[1]];
  }
  if (axis === 1) {
    const r = nearEllipse(c, a, w, u);
    return [r[1], v, r[0]];
  }
  if (axis === 2) {
    const r = nearEllipse(a, b, u, v);
    return [r[0], r[1], w];
  }
  const a2 = a * a,
    b2 = b * b,
    c2 = c * c,
    au = a2 * u * u,
    bv = b2 * v * v,
    cw = c2 * w * w;
  let t =
      (u / a) * (u / a) + (v / b) * (v / b) + (w / c) * (w / c) < 1 ? 0 : Math.max(a, b, c) * Math.sqrt(u * u + v * v + w * w),
    P = 1,
    Q = 1,
    R = 1;
  for (let i = 0; i < 64; i++) {
    P = t + a2;
    Q = t + b2;
    R = t + c2;
    const P2 = P * P,
      Q2 = Q * Q,
      R2 = R * R,
      f = P2 * Q2 * R2 - au * Q2 * R2 - bv * P2 * R2 - cw * P2 * Q2;
    if (Math.abs(f) < 1e-9) break;
    t -= f / (2 * (P * Q * R * (Q * R + P * R + P * Q) - au * Q * R * (Q + R) - bv * P * R * (P + R) - cw * P * Q * (P + Q)));
  }
  return [(a2 * u) / P, (b2 * v) / Q, (c2 * w) / R];
}
function inv4(A) {
  const n = 4,
    M = A.map((r, i) => [...r, ...[0, 1, 2, 3].map((j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let b = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[b][c])) b = r;
    [M[c], M[b]] = [M[b], M[c]];
    const d = M[c][c];
    for (let k = 0; k < 2 * n; k++) M[c][k] /= d;
    for (let r = 0; r < n; r++)
      if (r !== c) {
        const f = M[r][c];
        if (f) for (let k = 0; k < 2 * n; k++) M[r][k] -= f * M[c][k];
      }
  }
  return M.map((r) => r.slice(n));
}
/* the point where a line from p1 touches the ellipsoid, in the plane vs . x + vs4 = 0 */
function ellipsoidTangent(p1e, r1, p1, a, vs, vs4) {
  if (Math.abs(p1e) < 0.0001) return p1.slice();
  r1 = r1.slice();
  const sq = (x) => x * x,
    ee = [0, 0, 0, 0],
    E = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 1, 1],
    ];
  let nr = [0, 1, 2].map((i) => (2 * r1[i]) / sq(a[i])),
    d1 = -dot(nr, r1),
    alpha = 0.01,
    vt = [0, 0, 0, 0],
    fakt;
  const err = () => {
    nr = [0, 1, 2].map((i) => (2 * r1[i]) / sq(a[i]));
    ee[0] = dot(vs, r1) + vs4;
    ee[1] = -1 + sq(r1[0] / a[0]) + sq(r1[1] / a[1]) + sq(r1[2] / a[2]);
    ee[2] = dot(nr, r1) + d1;
    ee[3] = dot(nr, p1) + d1;
    return sq(ee[0]) + sq(ee[1]) + sq(ee[2]) + sq(ee[3]);
  };
  let ssq = err(),
    ssqo = ssq;
  for (let nit = 0; ssq > 1e-8 && nit < 50; nit++) {
    for (let i = 0; i < 3; i++) {
      E[i][0] = vs[i];
      E[i][1] = (2 * r1[i]) / sq(a[i]);
      E[i][2] = (2 * (2 * r1[i])) / sq(a[i]);
      E[i][3] = (2 * p1[i]) / sq(a[i]);
    }
    const pc = dot(uz(sub(p1, r1)), uz(p1)),
      dd = pc > 0.1 ? 1 - Math.pow(pc, 100) : 1,
      v = [0, 1, 2, 3].map((i) => -(E[i][0] * ee[0] + E[i][1] * ee[1] + E[i][2] * ee[2] + E[i][3] * ee[3])),
      E2 = [0, 1, 2, 3].map((i) =>
        [0, 1, 2, 3].map((j) => E[i][0] * E[j][0] + E[i][1] * E[j][1] + E[i][2] * E[j][2] + E[i][3] * E[j][3]),
      ),
      diag = [0, 1, 2, 3].map((i) => E2[i][i]);
    let n2 = 0;
    while (ssq >= ssqo && n2 < 1000) {
      for (let i = 0; i < 4; i++) E2[i][i] = diag[i] * (1 + alpha);
      const I = inv4(E2);
      vt = [0, 1, 2, 3].map((i) => (dd * (I[i][0] * v[0] + I[i][1] * v[1] + I[i][2] * v[2] + I[i][3] * v[3])) / 16);
      for (let i = 0; i < 3; i++) r1[i] += vt[i];
      d1 += vt[3];
      ssqo = ssq;
      ssq = err();
      alpha *= 4;
      n2++;
    }
    alpha /= 8;
    fakt = 0.5;
    n2 = 0;
    while (ssq <= ssqo && n2 < 1000) {
      fakt *= 2;
      for (let i = 0; i < 3; i++) r1[i] += vt[i] * fakt;
      d1 += vt[3] * fakt;
      ssqo = ssq;
      ssq = err();
      n2++;
    }
    for (let i = 0; i < 3; i++) r1[i] -= vt[i] * fakt;
    d1 -= vt[3] * fakt;
    ssq = err();
    ssqo = ssq;
  }
  return r1;
}
/* the way over the surface between the two touching points, as a row of points about 1 mm apart */
function ellipsoidArc(r1, r2, a, vs, vs4, far, factor) {
  const len = dist(r1, r2) / factor;
  if (len < 0.001) return { pts: [r1, r2], L: len * factor };
  const nSeg = Math.min(499, Math.floor(len / 0.001));
  let im = 0;
  for (let i = 1; i < 3; i++) if (Math.abs(vs[i]) > Math.abs(vs[im])) im = i;
  const a0 = [0, 0, 0];
  a0[im] = -vs4 / vs[im];
  const ar1 = uz(sub(r1, a0)),
    ar2 = uz(sub(r2, a0)),
    phi0 = Math.acos(Math.max(-1, Math.min(1, dot(ar1, ar2)))),
    dphi = far ? -(2 * Math.PI - phi0) / nSeg : phi0 / nSeg,
    vsy = cross(uz(cross(ar1, ar2)), ar1),
    f2 = [a0[0] / a[0], a0[1] / a[1], a0[2] / a[2]],
    cc = dot(f2, f2) - 1,
    pts = [r1];
  for (let i = 0; i < nSeg - 1; i++) {
    const phi = (i + 1) * dphi,
      c = Math.cos(phi),
      s = Math.sin(phi),
      r = [ar1[0] * c + vsy[0] * s, ar1[1] * c + vsy[1] * s, ar1[2] * c + vsy[2] * s],
      f1 = [r[0] / a[0], r[1] / a[1], r[2] / a[2]],
      aa = dot(f1, f1),
      bb = 2 * dot(f1, f2),
      mu = (-bb + Math.sqrt(bb * bb - 4 * aa * cc)) / (2 * aa);
    pts.push([a0[0] + mu * r[0], a0[1] + mu * r[1], a0[2] + mu * r[2]]);
  }
  pts.push(r2);
  let L = 0;
  for (let i = 0; i < nSeg; i++) L += dist(pts[i], pts[i + 1]);
  return { pts, L };
}
function wrapEllipsoid(o, P1, P2, method) {
  const D = o.dim;
  if (!(D[0] > 0 && D[1] > 0 && D[2] > 0)) return { c: 0 };
  const hybrid = method !== "midpoint" && method !== "axial",
    axial = method === "axial",
    factor = 3 / (D[0] + D[1] + D[2]),
    p1 = mulS(P1, factor),
    p2 = mulS(P2, factor),
    a = mulS(D, factor),
    sq = (x) => x * x,
    lin = (A, B, k) => [A[0] + k * B[0], A[1] + k * B[1], A[2] + k * B[2]];
  let p1e = -1,
    p2e = -1;
  for (let i = 0; i < 3; i++) {
    p1e += sq(p1[i] / a[i]);
    p2e += sq(p2[i] / a[i]);
  }
  if (p1e < -0.0001 || p2e < -0.0001) return { c: 1 };
  const p1p2 = sub(p1, p2);
  if (Math.abs(dot(uz(p1), uz(p2)) - 1) < 0.0001) return { c: 0 };
  const f1 = [p1p2[0] / a[0], p1p2[1] / a[1], p1p2[2] / a[2]],
    f2 = [p2[0] / a[0], p2[1] / a[1], p2[2] / a[2]],
    aa = dot(f1, f1),
    bb = 2 * dot(f1, f2),
    disc = bb * bb - 4 * aa * (dot(f2, f2) - 1);
  if (disc < 0) return { c: 0 };
  const l1 = (-bb + Math.sqrt(disc)) / (2 * aa),
    l2 = (-bb - Math.sqrt(disc)) / (2 * aa);
  if (!(0 < l1 && l1 < 1) || !(0 < l2 && l2 < 1)) return { c: 0 };
  let r1 = lin(p2, p1p2, l1),
    r2 = lin(p2, p1p2, l2);
  const r1r2 = sub(r2, r1),
    mu = uz(p1p2).map(Math.abs),
    t = [0, 0, 0],
    tsv = [],
    tc1 = [];
  for (let i = 0; i < 3; i++) {
    t[i] = -r1[i] / r1r2[i];
    tsv[i] = lin(r1, r1r2, t[i]);
    tc1[i] = nearEllipsoid(a, tsv[i], i);
  }
  let best = 0;
  for (let i = 1; i < 3; i++) if (mu[i] > mu[best]) best = i;
  let c1,
    sv,
    fan = -Infinity;
  if (hybrid || axial) {
    if (hybrid && mu[best] > MU_MIN) {
      let s = 1;
      if (t[best] < 0 || t[best] > 1) s = 0;
      else if (t[best] < SV_BLEND) s = t[best] / SV_BLEND;
      else if (t[best] > 1 - SV_BLEND) s = (1 - t[best]) / SV_BLEND;
      if (s < 1) mu[best] = MU_MIN + s * (mu[best] - MU_MIN);
    }
    if (axial || mu[best] > MU_MIN) {
      c1 = tc1[best].slice();
      sv = tsv[best].slice();
    }
    if (hybrid && mu[best] < MU_MAX) {
      let sum = [0, 0, 0];
      const mid = lin(r1, r1r2, 0.5);
      for (let i = 1; i < FAN - 1; i++) {
        const q = lin(r1, r1r2, i / FAN),
          v = uz(sub(nearEllipsoid(a, q), q));
        sum = add(sum, v);
      }
      const out = add(mid, uz(sum));
      if (mu[best] <= MU_MIN) {
        c1 = nearEllipsoid(a, out);
        sv = mid;
        fan = 1;
      } else {
        const tt = (mu[best] - MU_MIN) / (MU_MAX - MU_MIN),
          n = nearEllipsoid(a, out);
        sv = [0, 1, 2].map((i) => tt * sv[i] + (1 - tt) * mid[i]);
        c1 = nearEllipsoid(
          a,
          [0, 1, 2].map((i) => tt * c1[i] + (1 - tt) * n[i]),
        );
        fan = 1 - tt;
      }
    }
  } else {
    sv = lin(r1, r1r2, 0.5);
    c1 = nearEllipsoid(a, sv);
  }
  if (!axial || (t[best] > 0 && t[best] < 1)) {
    r1 = c1.slice();
    r2 = c1.slice();
  }
  if (o.sg && SG(c1[o.ax]) !== o.sg) {
    const orig = c1[o.ax];
    c1 = c1.slice();
    c1[o.ax] = -c1[o.ax];
    r1 = c1.slice();
    r2 = c1.slice();
    /* OpenSim compares the weight with minus infinity in a way that is never true, so the weight stays as the fan left it */
    if (fan > 1) fan = 1;
    if (fan > 0) {
      c1[o.ax] += fan * ((orig + c1[o.ax]) / 2 - c1[o.ax]);
      c1 = nearEllipsoid(a, c1);
    }
  }
  const vs = uz(cross(p1p2, sub(p1, c1))),
    vs4 = -dot(vs, c1);
  r1 = ellipsoidTangent(p1e, r1, p1, a, vs, vs4);
  r2 = ellipsoidTangent(p2e, r2, p2, a, vs, vs4);
  let A = ellipsoidArc(r1, r2, a, vs, vs4, false, factor);
  if (o.sg && A.pts.length > 2) {
    const w1 = A.pts[1],
      w2 = A.pts[A.pts.length - 2];
    if (dot(uz(sub(p1, r1)), uz(sub(w1, r1))) > 0 || dot(uz(sub(p2, r2)), uz(sub(w2, r2))) > 0)
      A = ellipsoidArc(r1, r2, a, vs, vs4, true, factor);
  }
  if (!(A.L >= 0) || !r1.every(isFinite) || !r2.every(isFinite)) return { c: 0 };
  /* the length comes from all points; for drawing, at most about thirty of them are kept */
  const k = 1 / factor,
    step = Math.max(1, Math.ceil((A.pts.length - 2) / 30)),
    arc = [];
  for (let i = step; i < A.pts.length - 1; i += step) arc.push(mulS(A.pts[i], k));
  return { c: 3, r1: mulS(r1, k), r2: mulS(r2, k), L: A.L * k, arc };
}
/* ---- a ring (WrapTorus.cpp). OpenSim looks for the point of the ring's middle circle that the line comes closest to, puts a
   long cylinder with the ring's inner radius there, along the circle, and wraps the line over that cylinder.
   The closest point is found with OpenSim's own least-squares routine (Lmdif.cpp, after MINPACK lmdif), started at each end of
   the line. lm1 is that routine written out for one unknown and one residual, step by step, with OpenSim's two changes: a
   fixed difference step of 1e-5, and the first step bound set to `factor` when factor * |diag x| is at most 1e-4. */
const en1 = (x) => {
  const a = Math.abs(x);
  return a > 3.834e-20 && a < 1.304e19 ? Math.sqrt(a * a) : a;
};
function lm1(f, x0) {
  const ftol = 1e-4,
    xtol = 1e-4,
    gtol = 0,
    maxfev = 500,
    factor = 0.2,
    MACHEP = 1.2e-16,
    DWARF = 1e-38;
  let x = x0,
    fvec = f(x),
    nfev = 1,
    fnorm = en1(fvec),
    par = 0,
    iter = 1,
    diag = 0,
    delta = 0,
    xnorm = 0,
    info = 0,
    gnorm = 0;
  outer: for (;;) {
    /* fdjac2 */
    const fjac = (f(x + 1e-5) - fvec) / 1e-5;
    /* qrfac: one column. acnorm is its length, r the upper triangle, a what is left of the Householder vector */
    const acnorm = en1(fjac);
    let a = fjac,
      r = -0;
    if (acnorm !== 0) {
      const ajnorm = fjac < 0 ? -acnorm : acnorm;
      a = fjac / ajnorm + 1;
      r = -ajnorm;
    }
    if (iter === 1) {
      diag = acnorm === 0 ? 1 : acnorm;
      xnorm = en1(diag * x);
      delta = factor * xnorm;
      if (Math.abs(delta) <= 1e-4) delta = factor;
    }
    /* (q transpose) * fvec */
    let qtf = fvec;
    if (a !== 0) qtf += a * (-(a * qtf) / a);
    gnorm = 0;
    if (fnorm !== 0 && acnorm !== 0) gnorm = Math.max(gnorm, Math.abs((r * (qtf / fnorm)) / acnorm));
    if (gnorm <= gtol) info = 4;
    if (info !== 0) break;
    diag = Math.max(diag, acnorm);
    for (;;) {
      /* lmpar */
      let p = r === 0 ? 0 : qtf / r,
        it = 0,
        w2 = diag * p,
        dxnorm = en1(w2),
        fp = dxnorm - delta;
      if (!(fp <= 0.1 * delta)) {
        let parl = 0;
        if (r !== 0) {
          const t = en1((diag * (w2 / dxnorm)) / r);
          parl = fp / delta / t / t;
        }
        const gn = en1((r * qtf) / diag);
        let paru = gn / delta;
        if (paru === 0) paru = DWARF / Math.min(delta, 0.1);
        par = Math.max(par, parl);
        par = Math.min(par, paru);
        if (par === 0) par = gn / dxnorm;
        for (;;) {
          it++;
          if (par === 0) par = Math.max(DWARF, 0.001 * paru);
          /* qrsolv with the one added row sqrt(par) * diag */
          const sd = Math.sqrt(par) * diag;
          let rr = r,
            wa = qtf;
          if (sd !== 0) {
            let cos, sin;
            if (Math.abs(rr) < Math.abs(sd)) {
              const cotan = rr / sd;
              sin = 0.5 / Math.sqrt(0.25 + 0.25 * cotan * cotan);
              cos = sin * cotan;
            } else {
              const tan = sd / rr;
              cos = 0.5 / Math.sqrt(0.25 + 0.25 * tan * tan);
              sin = cos * tan;
            }
            rr = cos * rr + sin * sd;
            wa = cos * wa + sin * 0;
          }
          const sdiag = rr;
          p = sdiag === 0 ? 0 : wa / sdiag;
          w2 = diag * p;
          dxnorm = en1(w2);
          const before = fp;
          fp = dxnorm - delta;
          if (Math.abs(fp) <= 0.1 * delta || (parl === 0 && fp <= before && before < 0) || it === 10) break;
          const t = en1((diag * (w2 / dxnorm)) / sdiag),
            parc = fp / delta / t / t;
          if (fp > 0) parl = Math.max(parl, par);
          if (fp < 0) paru = Math.min(paru, par);
          par = Math.max(parl, par + parc);
        }
      }
      if (it === 0) par = 0;
      /* the step, and how good it was */
      const step = -p,
        x2 = x + step,
        pnorm = en1(diag * step);
      if (iter === 1) delta = Math.min(delta, pnorm);
      const f2 = f(x2);
      nfev++;
      const fnorm1 = en1(f2);
      let actred = -1;
      if (0.1 * fnorm1 < fnorm) {
        const t = fnorm1 / fnorm;
        actred = 1 - t * t;
      }
      const t1 = en1(r * step) / fnorm,
        t2 = (Math.sqrt(par) * pnorm) / fnorm,
        prered = t1 * t1 + (t2 * t2) / 0.5,
        dirder = -(t1 * t1 + t2 * t2);
      let ratio = 0;
      if (prered !== 0) ratio = actred / prered;
      if (ratio <= 0.25) {
        let t = actred >= 0 ? 0.5 : (0.5 * dirder) / (dirder + 0.5 * actred);
        if (0.1 * fnorm1 >= fnorm || t < 0.1) t = 0.1;
        delta = t * Math.min(delta, pnorm / 0.1);
        par = par / t;
      } else if (par === 0 || ratio >= 0.75) {
        delta = pnorm / 0.5;
        par = 0.5 * par;
      }
      if (ratio >= 1e-4) {
        x = x2;
        xnorm = en1(diag * x);
        fvec = f2;
        fnorm = fnorm1;
        iter++;
      }
      const small = Math.abs(actred) <= ftol && prered <= ftol && 0.5 * ratio <= 1;
      if (small) info = 1;
      if (delta <= xtol * xnorm) info = 2;
      if (small && info === 2) info = 3;
      if (info !== 0) break outer;
      if (nfev >= maxfev) info = 5;
      if (Math.abs(actred) <= MACHEP && prered <= MACHEP && 0.5 * ratio <= 1) info = 6;
      if (delta <= MACHEP * xnorm) info = 7;
      if (gnorm <= MACHEP) info = 8;
      if (info !== 0) break outer;
      if (ratio < 1e-4) continue;
      continue outer;
    }
  }
  return x;
}
/* the point of the circle (radius R, in the plane z = 0, about the origin) nearest to the line from p1 to p2; null where a ring
   that is limited to one side has no such point there (WrapTorus::findClosestPoint) */
function ringPoint(R, p1, p2, sg, ax) {
  const pass = (a, b) => {
    const res = (u) => {
      const mag = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2])),
        nx = (b[0] - a[0]) / mag,
        ny = (b[1] - a[1]) / mag,
        nz = (b[2] - a[2]) / mag,
        c2 = 2 * (a[0] * nx + a[1] * ny + a[2] * nz),
        c3 = a[0] * nx + a[1] * ny,
        c4 = nx * nx + ny * ny,
        c5 = a[0] * a[0] + a[1] * a[1];
      return c2 + 2 * u - (2 * R * (2 * c4 * u + 2 * c3)) / Math.sqrt(u * u * c4 + 2 * c3 * u + c5);
    };
    const u = lm1(res, 0),
      mag = Math.sqrt((p2[0] - p1[0]) * (p2[0] - p1[0]) + (p2[1] - p1[1]) * (p2[1] - p1[1]) + (p2[2] - p1[2]) * (p2[2] - p1[2])),
      x = a[0] + (u * (b[0] - a[0])) / mag,
      y = a[1] + (u * (b[1] - a[1])) / mag,
      z = a[2] + (u * (b[2] - a[2])) / mag;
    return { p: [x, y, z], d: Math.sqrt(x * x + y * y + z * z + R * R - 2 * R * Math.sqrt(x * x + y * y)) };
  };
  const A = pass(p1, p2),
    B = pass(p2, p1);
  let best;
  if (sg) {
    const a = SG(A.p[ax]) === sg,
      b = SG(B.p[ax]) === sg;
    if (a && b) best = A.d < B.d ? A : B;
    else if (a) best = A;
    else if (b) best = B;
    else return null;
  } else best = A.d < B.d ? A : B;
  const m = Math.sqrt(best.p[0] * best.p[0] + best.p[1] * best.p[1]);
  return [(best.p[0] * R) / m, (best.p[1] * R) / m, 0];
}
function wrapTorus(o, P, Q, single) {
  const c = ringPoint(o.ro, P, Q, o.sg, o.ax);
  if (!c || !isFinite(c[0]) || !isFinite(c[1])) return { c: 0 };
  /* the cylinder's own axes in the ring's frame: x from the circle towards the middle of the ring, y = (0, 0, -1), z along
     the circle. The cylinder made here has OpenSim's defaults: 10000 long, and wrapping on its +x side only */
  const m = Math.hypot(c[0], c[1]),
    X = m > 0 ? [-c[0] / m, -c[1] / m, 0] : [0, 0, 0],
    Z = [-X[1], X[0], 0],
    to = (p) => {
      const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
      return [X[0] * d[0] + X[1] * d[1], -d[2], Z[0] * d[0] + Z[1] * d[1]];
    },
    back = (q) => [c[0] + X[0] * q[0] + Z[0] * q[2], c[1] + X[1] * q[0] + Z[1] * q[2], c[2] - q[1]],
    r = wrapCylinder({ r: o.ri, L: 10000, ax: 0, sg: 1 }, to(P), to(Q), single);
  /* with any other answer of the cylinder OpenSim's ring hands back points that were never calculated, and its path then
     takes no wrap (GeometryPath compares a length that is not a number) */
  if (r.c < 2) return { c: 0 };
  return { c: 2, r1: back(r.r1), r2: back(r.r2), L: r.L, arc: r.arc.map(back) };
}
const wrapLine = (o, P, Q, single, method) =>
  o.type === "WrapCylinder"
    ? wrapCylinder(o, P, Q, single)
    : o.type === "WrapSphere"
      ? wrapSphere(o, P, Q)
      : o.type === "WrapEllipsoid"
        ? wrapEllipsoid(o, P, Q, method)
        : o.type === "WrapTorus"
          ? wrapTorus(o, P, Q, single)
          : { c: 0 };

/* the way of one muscle in the lab: points, and its length */
export function musclePath(m, B, v) {
  let path = [];
  const N = m.pts.length,
    act = [];
  for (let i = 0; i < N; i++) {
    const P = m.pts[i];
    if (P.on && P.c in v && (v[P.c] < P.on[0] - 1e-5 || v[P.c] > P.on[1] + 1e-5)) continue;
    let l = P.l;
    if (P.mv) l = P.mv.map((f, k) => (f && f.c in v ? f.f([v[f.c]]) : P.l[k]));
    act.push(i);
    path.push({ i, g: xp(B[P.body], xp(P.X, l)) });
  }
  const W = m.ws,
    nW = W.length;
  if (nW && path.length > 1) {
    const ord = W.map((_, i) => i),
      T = W.map((w) => {
        const F = XX(B[w.o.body], w.o.X);
        return { F, I: inv(F) };
      });
    let prev = Infinity;
    for (let kk = 0; kk < (nW < 2 ? 1 : 8); kk++) {
      const res = [];
      let stop = false;
      for (let i = 0; i < nW && !stop; i++) {
        res[i] = 0;
        const k = ord[i],
          w = W[k],
          o = w.o;
        path = path.filter((e) => e.w !== k);
        if (!o.active) continue;
        const a = w.a < 1 ? 0 : w.a - 1,
          b = w.b < 1 ? N - 1 : w.b - 1,
          f = act.find((x) => x >= a && x <= b);
        let e = -1;
        for (const x of act) if (x >= a && x <= b) e = x;
        if (f === undefined || e < 0) {
          stop = true;
          break;
        }
        const s = path.findIndex((p) => p.i === f),
          z = path.findIndex((p) => p.i === e);
        let best = null,
          min = Infinity;
        for (let j = s; j < z; j++) {
          const A = path[j],
            C = path[j + 1];
          if (A.w !== undefined && C.w !== undefined && W[A.w].o === W[C.w].o) continue;
          const r = wrapLine(o, xp(T[k].I, A.g), xp(T[k].I, C.g), nW === 1, w.me);
          res[i] = r.c;
          if (r.c < 2) continue;
          r.g1 = xp(T[k].F, r.r1);
          r.g2 = xp(T[k].F, r.r2);
          if (r.c === 3) {
            best = { r, j };
            break;
          }
          const ch = dist(A.g, r.g1) + r.L + dist(C.g, r.g2) - dist(A.g, C.g);
          if (ch < min) {
            min = ch;
            best = { r, j };
          }
        }
        if (best)
          path.splice(
            best.j + 1,
            0,
            { w: k, g: best.r.g1 },
            { w: k, g: best.r.g2, arc: best.r.arc.map((p) => xp(T[k].F, p)), L: best.r.L },
          );
      }
      const l = plen(path, W);
      if (stop || Math.abs(l - prev) < 0.0005) break;
      prev = l;
      if (kk === 0 && nW > 1 && res[0] === 0 && res[1] === 1) {
        ord[0] = 1;
        ord[1] = 0;
        path = path.filter((e) => e.w !== 0);
      }
    }
  }
  const pts = [];
  for (const e of path) {
    if (e.arc) pts.push(...e.arc);
    pts.push(e.g);
  }
  return { pts, L: plen(path, W) };
}
function plen(path, W) {
  let L = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    L += b.arc && a.w === b.w ? b.L : dist(a.g, b.g);
  }
  return L;
}

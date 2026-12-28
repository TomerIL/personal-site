/* Reads what people drop onto the page and finds out what it is. Nothing leaves the device. */
export function table(text, name = "") {
  /* lines may end as on Windows, Unix or the old Mac */
  const L = text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  let h = L.findIndex((l) => /^\s*endheader\s*$/i.test(l)),
    head = {},
    title = "";
  if (h >= 0) {
    for (let i = 0; i < h; i++) {
      const m = /^\s*([^=]+?)\s*=\s*(.*)$/.exec(L[i]),
        a = /^\s*angles are in (degrees|radians)\./i.exec(L[i]);
      if (m) head[m[1].toLowerCase()] = m[2].trim();
      else if (a) head.angles = a[1].toLowerCase();
      else {
        const w = L[i].trim().split(/\s+/);
        if (/^(datacolumns|datarows|range|name|nrows|ncolumns|nr|nc|version|indegrees|datatype)$/i.test(w[0]))
          head[w[0].toLowerCase()] = w.slice(1).join(" ");
        else if (!title && L[i].trim()) title = L[i].trim();
      }
    }
  }
  const kind = (head.datatype || "double").toLowerCase(),
    version = parseFloat(head.version) || 0;
  if (kind !== "double")
    throw new Error(
      "this table holds " +
        ({ quaternion: "orientations", vec3: "points in space" }[kind] || kind + " values") +
        ", several numbers in each cell. This page reads tables with one number in each cell.",
    );
  let i = h + 1;
  while (i < L.length && !L[i].trim()) i++;
  if (i >= L.length) throw new Error("no table of numbers in this file");
  /* OpenSim splits the labels of its newer tables (version 2 and up) at tabs only, and those of older ones at any white space */
  const tab = L[i].includes("\t") && (h < 0 || version >= 2),
    /* a table from a spreadsheet: commas between the cells, or semicolons with a comma as the decimal sign */
    semi = !tab && L[i].includes(";") && h < 0,
    comma = !tab && !semi && L[i].includes(",") && h < 0,
    sep = tab ? "\t" : semi ? ";" : comma ? "," : /\s+/;
  const names = L[i]
    .trim()
    .split(sep)
    .map((s) => s.trim())
    .filter((s, k) => s || tab);
  const rows = [];
  for (i++; i < L.length; i++) {
    const l = L[i].trim();
    if (!l) continue;
    const w = semi
      ? l.split(";").map((x) => Number(x.trim().replace(",", ".")))
      : (comma ? l.split(",") : l.split(/\s+/)).map(Number);
    if (!(w.length >= 2 && isFinite(w[0]))) continue;
    /* two rows with the same time: the later one counts, as in OpenSim */
    if (rows.length && rows[rows.length - 1][0] === w[0]) rows[rows.length - 1] = w;
    else rows.push(w);
  }
  if (!rows.length || names.length < 2) throw new Error("no table of numbers in this file");
  const back = rows.findIndex((r, k) => k && r[0] < rows[k - 1][0]);
  if (back > 0 && h >= 0 && !names.some((k) => /time/i.test(k))) throw new Error("this table has no time column");
  if (back > 0)
    throw new Error(
      "the times in the first column go back at row " + (back + 1) + ". This page needs times that rise from row to row.",
    );
  const n = rows.length,
    t = Float64Array.from(rows, (r) => r[0]),
    c = {},
    order = [];
  names.forEach((k, j) => {
    if (j === 0 || !k) return;
    let q = k;
    while (q in c) q += "'";
    c[q] = Float64Array.from(rows, (r) => r[j]);
    order.push(q);
  });
  /* degrees or radians, by OpenSim's own rule: the line inDegrees (yes or y), else the line "Angles are in ...";
     a .mot file without a version line always counts as degrees; without any of these, radians */
  const old = version < 1 && /\.mot$/i.test(name);
  let deg = "indegrees" in head ? /^(yes|y)$/i.test(head.indegrees.trim()) : head.angles === "degrees",
    why = "indegrees" in head ? "line" : head.angles ? "angles" : "none";
  if (old && !deg) {
    deg = true;
    why = "old";
  }
  return { t, c, names: order, n, head, title, deg, why };
}
export function at(T, k, x) {
  const t = T.t,
    y = T.c[k],
    n = t.length;
  if (!y) return NaN;
  if (x <= t[0]) return y[0];
  if (x >= t[n - 1]) return y[n - 1];
  let a = 0,
    b = n - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    t[m] <= x ? (a = m) : (b = m);
  }
  const d = t[b] - t[a];
  return d > 0 ? y[a] + ((y[b] - y[a]) * (x - t[a])) / d : y[a];
}
const short = (n) => {
  const s = n.split(/[\/|]/).filter(Boolean),
    e = s[s.length - 1];
  return /^(value|activation|speed|fiber_length|normalized_fiber_length|fiber_force|tendon_force|actuation|excitation)$/.test(
    e,
  ) && s.length > 1
    ? [s[s.length - 2], e]
    : [s[s.length - 1], ""];
};
/* which columns are joint coordinates of this model */
export function motionOf(T, M) {
  const m = {};
  for (const n of T.names) {
    const [k0, e] = short(n);
    if (e !== "" && e !== "value") continue;
    /* a coordinate that shares its name with one of another joint is known as joint/name (see osim.js) */
    const s = n.split(/[\/|]/).filter(Boolean),
      j = s.length > (e ? 2 : 1) ? s[s.length - (e ? 3 : 2)] + "/" + k0 : "",
      k = j && M.coords[j] ? j : k0;
    if (M.coords[k] && !(k in m)) m[k] = n;
  }
  return m;
}
export function poseAt(T, map, M, x) {
  const q = {};
  for (const k in map) {
    const v = at(T, map[k], x);
    q[k] = T.deg && M.coords[k].rot ? (v * Math.PI) / 180 : v;
  }
  return q;
}
export function musclesOf(T, M) {
  const m = {},
    E = {},
    S = new Set(M.muscles.map((x) => x.n));
  let kind = "";
  for (const n of T.names) {
    let [k, e] = short(n);
    k = k.replace(/\.(activation|force|excitation)$/i, (_, x) => {
      e = x.toLowerCase();
      return "";
    });
    if (!S.has(k) || (e && /length|velocity|speed/.test(e))) continue;
    /* a table of states and controls has several columns for one muscle: the one that is called activation counts */
    if (!(k in m) || (e === "activation" && E[k] !== "activation")) {
      m[k] = n;
      E[k] = e;
    }
    kind = kind || e;
  }
  const c = Object.keys(m).length;
  if (!c) return null;
  /* named: every column says by its own name that it is an activation */
  const named = Object.values(E).every((e) => e === "activation");
  if (named) kind = "activation";
  let mx = 0;
  for (const k in m) for (const v of T.c[m[k]]) if (v > mx) mx = v;
  if (!/activation|excitation/.test(kind)) kind = /activation/i.test(T.title) || mx <= 1.02 ? "activation" : "force";
  else kind = "activation";
  return { map: m, kind, max: mx, count: c, named };
}
/* force plates: any three columns ..vx ..vy ..vz that have ..px ..py ..pz beside them */
export function forcesOf(T) {
  const N = new Set(T.names),
    out = [];
  for (const n of T.names) {
    const m = /^(.*)v(x)(.*)$/i.exec(n);
    if (!m) continue;
    const f = (a, b) => m[1] + (m[0][m[1].length] === "V" ? a.toUpperCase() : a) + b + m[3],
      v = ["x", "y", "z"].map((a) => f("v", a)),
      p = ["x", "y", "z"].map((a) => f("p", a));
    if ([...v, ...p].every((k) => N.has(k)))
      out.push({
        v,
        p,
        name: n,
        side: /(^|[_\d. ])(r|right)([_\d. ]|$)/i.test(m[1] + "_" + m[3])
          ? "r"
          : /(^|[_\d. ])(l|left)([_\d. ]|$)/i.test(m[1] + "_" + m[3])
            ? "l"
            : "",
      });
  }
  /* a force without a side that has a left one of the same name beside it (ground_force, l_ground_force) is the right one */
  for (const f of out) if (!f.side && out.some((g) => g.side === "l" && /^(l|left)_/i.test(g.name) && g.name.replace(/^(l|left)_/i, "") === f.name)) f.side = "r";
  return out;
}
/* the file that says on which body each force acts (ExternalLoads) */
export function loadsOf(text) {
  const out = [],
    get = (x, k) => ((new RegExp("<" + k + ">([^<]*)</" + k + ">").exec(x) || [])[1] || "").trim();
  for (const m of text
    .replace(/<!--[\s\S]*?-->/g, "")
    .matchAll(/<ExternalForce\s+name="([^"]*)"[^>]*>([\s\S]*?)<\/ExternalForce>/g)) {
    const x = m[2];
    if (get(x, "isDisabled") === "true" || get(x, "appliesForce") === "false") continue;
    const last = (s) => s.split("/").pop();
    out.push({
      name: m[1],
      body: last(get(x, "applied_to_body")),
      v: get(x, "force_identifier"),
      p: get(x, "point_identifier"),
      inV: last(get(x, "force_expressed_in_body")) || "ground",
      inP: last(get(x, "point_expressed_in_body")) || "ground",
    });
  }
  return out;
}
/* Force and point of application at one moment, between the rows as OpenSim's Storage gives them: on a straight line.
   One exception, a choice of this page: next to a row without force (below 20 N) the point is taken from the row with
   force. Many files hold a point of 0, 0, 0 while the foot is in the air, and a straight line from there would draw the
   first force of a landing far away from the foot. */
export function forceAt(T, f, x) {
  const F = f.v.map((k) => at(T, k, x)),
    t = T.t,
    n = t.length;
  if (n > 1 && x > t[0] && x < t[n - 1]) {
    let a = 0,
      b = n - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      t[m] <= x ? (a = m) : (b = m);
    }
    const mag = (i) => Math.hypot(...f.v.map((k) => T.c[k][i])),
      fa = mag(a),
      fb = mag(b);
    if (fa < 20 !== fb < 20) {
      const i = fa < 20 ? b : a;
      return { F, P: f.p.map((k) => T.c[k][i]) };
    }
  }
  return { F, P: f.p.map((k) => at(T, k, x)) };
}
export function trc(text) {
  const L = text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/),
    k = L.findIndex((l) => /^\s*Frame#?/i.test(l));
  if (k < 0) throw new Error("not a .trc file");
  /* the unit is the one word mm, cm or m in the line above; some programs put empty columns between the values */
  const u =
      (L[k - 1] || "")
        .split("\t")
        .map((x) => x.trim().toLowerCase())
        .find((x) => /^(mm|cm|m)$/.test(x)) || "mm",
    s = u === "m" ? 1 : u === "cm" ? 0.01 : 0.001,
    names = L[k]
      .split("\t")
      .slice(2)
      .map((x) => x.trim())
      .filter(Boolean),
    t = [],
    P = [];
  for (let i = k + 2; i < L.length; i++) {
    const w = L[i].split("\t");
    if (w.length < 5 || !isFinite(parseFloat(w[1]))) continue;
    t.push(+w[1]);
    P.push(
      names.map((_, j) => {
        const a = [w[2 + 3 * j], w[3 + 3 * j], w[4 + 3 * j]];
        return a.some((x) => x === undefined || x.trim() === "") || a.every((x) => +x === 0) ? null : a.map((x) => +x * s);
      }),
    );
  }
  return { t: Float64Array.from(t), P, names };
}
export function what(name, text) {
  const h = text.slice(0, 4000);
  if (/<OpenSimDocument|<Model[\s>]/.test(h)) {
    if (/<Model[\s>]/.test(text)) return "model";
    if (/<ExternalLoads/.test(text)) return "loads";
    return "other";
  }
  if (/\.trc$/i.test(name) || /^\s*PathFileType/.test(h)) return "markers";
  if (/\.(mot|sto|csv|txt)$/i.test(name) || /endheader/i.test(h)) return "table";
  return "other";
}

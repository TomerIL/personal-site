/* One HTML file that holds everything: this program, the model and the shown part of the recording. Readers can turn the body, play it and point at muscles, also without internet. */
import { pack } from "./mesh.js";
const MODULES = [
  "osim.js",
  "color.js",
  "files.js",
  "names.js",
  "kinds.js",
  "parts.js",
  "mesh.js",
  "bones.js",
  "flesh.js",
  "body.js",
  "doc.js",
  "gl.js",
  "looks.js",
  "marks.js",
  "stage.js",
  "figure.js",
  "film.js",
  "signs.js",
  "press.js",
  "paint.js",
  "save.js",
  "page.js",
  "blender-script.js",
  "blender.js",
  "main.js",
];
const FONTS = [
  "fonts/archivo.woff2",
  "fonts/archivo-500.woff2",
  "fonts/archivo-700.woff2",
  "fonts/arimo-400.woff2",
  "fonts/arimo-700.woff2",
];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const b64 = (u) => {
  let s = "";
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
};
const read = async (u) => {
  const r = await fetch(u);
  if (!r.ok) throw new Error("Could not read " + u + ".");
  return r;
};
/* the shown part of a table, with at most 250 rows per second */
function cut(T, name, a, b) {
  const pad = 0.03,
    i0 = Math.max(
      0,
      T.t.findIndex((t) => t >= a - pad),
    ),
    rows = [];
  let last = -1e9;
  const every = Math.max(0, 1 / 250 - 1e-4);
  for (let i = i0; i < T.n && T.t[i] <= b + pad; i++)
    if (T.t[i] - last >= every) {
      rows.push(i);
      last = T.t[i];
    }
  const num = (v) => String(+v.toPrecision(5));
  return {
    name,
    text:
      [
        T.title || "",
        "version=1",
        "nRows=" + rows.length,
        "nColumns=" + (T.names.length + 1),
        "inDegrees=" + (T.deg ? "yes" : "no"),
        "endheader",
        ["time", ...T.names].join("\t"),
        ...rows.map((i) => [+T.t[i].toFixed(5), ...T.names.map((n) => num(T.c[n][i]))].join("\t")),
      ].join("\n") + "\n",
  };
}
/* the markers of the shown part as a .trc file */
function cutMarkers(m, a, b) {
  const rows = [];
  m.t.forEach((t, i) => {
    if (t < a - 0.03 || t > b + 0.03) return;
    rows.push(
      [rows.length + 1, +t.toFixed(5), ...m.P[i].flatMap((p) => (p ? p.map((v) => (v * 1000).toFixed(1)) : ["", "", ""]))].join(
        "\t",
      ),
    );
  });
  const n = m.names.length,
    head = ["DataRate\tCameraRate\tNumFrames\tNumMarkers\tUnits", `0\t0\t${rows.length}\t${n}\tmm`];
  return {
    name: m.n,
    text: [
      "PathFileType\t4\t(X/Y/Z)\t" + m.n,
      ...head,
      "Frame#\tTime\t" + m.names.map((x) => x + "\t\t").join("\t"),
      "",
      ...rows,
    ].join("\n"),
  };
}
export async function webpage(D, S, title, words, { edited = false, t } = {}) {
  const [a, b] = D.range,
    M = {},
    F = {};
  await Promise.all([
    ...MODULES.map(async (m) => (M[m] = await (await read("app/" + m)).text())),
    ...FONTS.map(async (f) => (F[f] = b64(new Uint8Array(await (await read(f)).arrayBuffer())))),
  ]);
  const css = await (await read("style.css")).text();
  const bones = {};
  for (const p of D.body.used) bones[p.name] = p.packed || pack(p.mesh);
  const files = [
    { name: D.modelFile || "model.osim", text: D.modelText.replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><") },
    ...(D.tables || []).map((t) => cut(t.T, t.n, a, b)),
    ...(D.markers ? [cutMarkers(D.markers, a, b)] : []),
  ];
  const data = {
    M,
    F,
    css,
    bones,
    /* the shapes of the leg muscles, if this model uses them */
    atlas: D.body.flesh
      ? {
          ...D.lib.atlas,
          muscles: Object.fromEntries(Object.entries(D.lib.atlas.muscles).map(([k, { raw, round, ...m }]) => [k, m])),
        }
      : null,
    files,
    S: { ...S, range: [a, b] },
    words,
    /* true if the author changed the caption by hand: then it stays with the picture that was saved */
    edited,
    t,
    /* what each table holds and the ends of the scales. Both come from the whole recording, not from the part that is in this file */
    told: D.kinds,
    most: D.maxForce(),
    side: D.emgSide,
    example: D.example || false,
    part: D.now,
  };
  const zip = new Uint8Array(
    await new Response(new Blob([JSON.stringify(data)]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer(),
  );
  return new Blob(
    [
      `<!DOCTYPE html>
<html lang="en" class="reader" data-look="${S.looks[S.mode]}" data-mode="${S.mode}">
<head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#070b24;color:#f5f2ea;font:16px Arial,sans-serif}</style></head>
<body class="wait">
<header><h1>${esc(title)}</h1><div class="modes" role="tablist" aria-label="Kind of picture">${[
        ["plate", "Poses"],
        ["figure", "Curves"],
        ["film", "Film"],
        ["solid", "3D"],
      ]
        .map(([m, t]) => `<button type="button" role="tab" data-m="${m}" aria-selected="${m === S.mode}">${t}</button>`)
        .join("")}</div></header>
<main><section id="desk" aria-label="Picture"><div id="sheet" tabindex="0" role="application" aria-label="The picture. Arrow keys turn it, plus and minus come closer or go back, Enter asks the most active muscles one after the other." aria-describedby="words"><canvas id="page" width="16" height="9"></canvas><canvas id="veil" hidden></canvas><div id="hair" hidden></div></div><p id="hint"></p><div id="card" role="status" hidden></div><p id="wait" role="status">One moment</p></section>
<section id="strip" aria-label="Time"><button type="button" id="play" aria-label="Play" hidden><svg viewBox="0 0 20 20" aria-hidden="true"><path class="p" d="M5 3v14l12-7z"/><path class="s" d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg></button><div id="track"><canvas id="reel"></canvas><div id="head" role="slider" tabindex="0" aria-label="Moment" hidden></div></div></section>
<p id="words">${esc(words)}</p></main>
<script type="application/octet-stream" id="data">${b64(zip)}</script>
<script>
/* unpacks the program and the data from this file, then starts */
(async()=>{try{
const u=Uint8Array.from(atob(document.getElementById("data").textContent),c=>c.charCodeAt(0));
const d=JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate"))).text());
d.asset=p=>"data:font/woff2;base64,"+d.F[p];
const st=document.createElement("style");st.textContent=d.css.replace(/url\\((fonts\\/[\\w.-]+)\\)/g,(_,p)=>"url("+d.asset(p)+")");document.head.append(st);
const made={},load=n=>made[n]=made[n]||URL.createObjectURL(new Blob([d.M[n].replace(/(from\\s*)"\\.\\/([\\w-]+\\.js)"/g,(_,f,m)=>f+'"'+load(m)+'"')],{type:"text/javascript"}));
window.kinefigurePage=d;await import(load("main.js"));
}catch(e){console.error(e);document.getElementById("wait").textContent="This browser is too old for this page. Try a current Chrome, Edge, Firefox or Safari."}})();
</script>
</body></html>
`,
    ],
    { type: "text/html" },
  );
}

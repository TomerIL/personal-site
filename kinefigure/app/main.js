/* The page itself: what is on the table, the controls, the time strip, turning the picture, asking it, and saving. */
import { signs } from "./signs.js";
import { Doc } from "./doc.js";
import {
  plate,
  shades,
  bandsOf,
  without,
  fmt,
  stepOf,
  lands,
  loaded,
  mainSide,
  onTop,
  moments,
  elbow,
  rhythm,
  events,
} from "./stage.js";
import { figure, whose } from "./figure.js";
import { film, muscleOf } from "./film.js";
import { callouts, tagsOf, valueAt, newton, Notes } from "./marks.js";
import { look, LOOKS, TINTS } from "./looks.js";
import { scale } from "./color.js";
import { Press, compose } from "./press.js";
import { Screen, setFace, faceNow } from "./paint.js";
import * as out from "./save.js";
import * as shape from "./mesh.js";
import { what } from "./files.js";
import { Bones } from "./bones.js";
import { base, sideOf, muscleName } from "./names.js";
import { add, sub, dot, mulS, xp } from "./osim.js";
import { webpage } from "./page.js";
import { blend, filmTimes } from "./blender.js";
import { called, guessed } from "./parts.js";

const $ = (s) => document.querySelector(s),
  root = document.documentElement;
const el = (tag, o = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const k in o) {
    const v = o[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.filter((k) => k !== null && k !== undefined));
  return e;
};
/* opens a drawer and puts the focus on its title, not on the first button */
const openBox = (d) => {
  d.showModal();
  /* always from its top, not from where it was left */
  d.scrollTop = 0;
  const h = d.querySelector("h2");
  if (h) h.focus({ preventScroll: true });
};
const calm = matchMedia("(prefers-reduced-motion:reduce)"),
  /* the layout for a phone held upright; held sideways, a phone gets the layout of a computer */
  small = matchMedia("(max-width:619px), (max-width:899px) and (min-height:521px)"),
  finger = matchMedia("(pointer:coarse)"),
  /* a phone held sideways: the layout of a computer on a low screen */
  low = matchMedia("(max-width:899px) and (min-width:620px) and (max-height:520px)");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/* recordings to try the page with; only the first one is loaded at the start */
const DATASET = "Data: AddBiomechanics dataset (Werling et al. 2024, CC BY 4.0), recorded by ";
const TRIES = {
  turn: { name: "Sharp turn", file: "data/example-turn.json", bytes: 783558, title: "A sharp turn while running", from: "Data: Nitschke et al. 2022 and 2023 (CC BY 4.0)." },
  hop: {
    name: "Hop",
    file: "data/example-hop.json",
    bytes: 665850,
    title: "One hop on the left leg",
    from: DATASET + "Han et al. 2023.",
  },
  walk: {
    name: "Walk",
    file: "data/example.json",
    title: "One walk",
    from: "Data: the walking example that comes with OpenSim, from Rajagopal et al. 2016.",
  },
  squat: { name: "Squat", file: "data/example-squat.json", title: "Five squats", from: DATASET + "Uhlrich et al. 2023." },
  kick: { name: "Kick", file: "data/example-kick.json", title: "One kick", from: DATASET + "Han et al. 2023." },
  ostrich_run: { name: "Ostrich run", file: "data/example-ostrich_run.json", bytes: 1496258, title: "One running ostrich", from: "Data: Rankin, Rubenson and Hutchinson 2017 (CC0). Where the forces act was worked out for this page." },
  emu: { name: "Emu", file: "data/example-emu.json", bytes: 2007596, title: "A simulated emu", from: "A computer simulation, not a recorded bird. Data: van Bijlert 2026 (CC BY 4.0)." },
};
const FIRST = "turn";
/* the files of an example, with the bone shapes that come along */
const ready = (x) => [
  ...Object.entries(x.shapes || {}).map(([name, o]) => ({ name, mesh: shape.unpack(o) })),
  ...x.files,
];
/* the bones of the library that the model of an example names */
const bonesFor = (x) => lib.prepare(x.files.find((f) => /\.osim$/i.test(f.name)).text);

/* a page that was saved from here carries its data along and shows no settings */
const READER = window.kinefigurePage || null;

/* ---------- state ---------- */
const VERSION = "0.4.11";
/* how finely a picture is drawn. n: directions of light on the screen, save: in a saved picture. Data and positions are the same. */
const DETAIL = {
  quick: { n: [1, 15], save: 40, film: 15, bump: 0.6, ratio: 1.5 },
  fine: { n: [5, 50], save: 75, film: 25, bump: 1, ratio: 2 },
  /* the finest one draws twice as many pixels as a plain screen shows */
  finest: { n: [5, 50, 160], save: 200, film: 50, bump: 1, ratio: 3, least: 2, round: true },
};
const view0 = (az = 0, el = 0) => ({ az, el, zoom: 1, px: 0, py: 0 });
const fresh = () => ({
  mode: "plate",
  looks: { plate: "black", figure: "white", film: "black", solid: "black" },
  tint: "red",
  by: "activation",
  size: 1,
  only: [],
  part: "whole",
  still: false,
  lines: true,
  fl: 0.95,
  legend: true,
  marks: false,
  emg: true,
  contact: true,
  side: "auto",
  plain: false,
  glow: true,
  names: true,
  face: "archivo",
  detail: S ? S.detail : null,
  range: null,
  plate: {
    n: 7,
    pace: "time",
    own: null,
    spread: 0,
    ratio: small.matches ? 4 / 3 : 16 / 9,
    ruler: true,
    trace: false,
    text: innerWidth < 560 ? 1.9 : 1.1,
  },
  figure: {
    width: innerWidth < 560 ? 90 : 190,
    poses: innerWidth < 560 ? 5 : 7,
    pace: "event",
    own: null,
    axis: "percent",
    sigs: [],
  },
  film: {
    ratio: small.matches ? 4 / 5 : 16 / 9,
    slow: 4,
    sigs: [],
    walk: true,
    sway: 10,
    ruler: true,
    trace: false,
    persp: 22,
    text: innerWidth < 560 ? 1.3 : 1.1,
  },
  solid: {
    ratio: 0,
    slow: 4,
    sigs: [],
    walk: true,
    sway: 0,
    ruler: true,
    trace: false,
    persp: 24,
    text: innerWidth < 560 ? 1.45 : 1,
  },
  view: { plate: view0(), figure: view0(), film: view0(24, 6), solid: view0(32, 8) },
});
let S = null;
S = fresh();
let D = null,
  lib = null,
  press = null,
  example = null,
  waiting = null,
  sig = new Map(),
  time = 0,
  playing = false,
  opening = false,
  holding = false;
const moving = () => S.mode === "film" || S.mode === "solid",
  level = () => DETAIL[S.detail] || DETAIL.fine,
  L = () => look(S.looks[S.mode], S.tint),
  dress = () => {
    root.dataset.look = S.looks[S.mode];
    reelKey = "";
  };
/* the shape of the picture in the 3D view: that of the free space on the screen */
const stageRatio = () => {
  const [w, h] = room();
  return Math.max(0.6, Math.min(2.4, w / h));
};
/* on a phone the names in the 3D view are at least eleven pixels high */
const readable = (m) => {
  /* a saved page keeps its poses on a phone, with larger letters */
  if (READER && small.matches && S.mode === "plate" && m.ratio >= 1.4)
    return m.text * Math.max(1, Math.min(1.7, 620 / room()[0]));
  if (S.mode !== "solid" || !small.matches) return m.text;
  const [w, h] = room(),
    A = m.ratio || Math.max(0.6, Math.min(2.4, w / h)),
    mm = Math.min(w, h * A) / (A >= 1 ? 320 : 320 * Math.max(0.6, A));
  return (m.text / 1.45) * Math.max(1.45, 11.3 / (10.5 * 0.3528 * mm));
};
/* how much of the 3D picture lies behind the top line of the page */
const behind = () => (READER || small.matches ? 0 : $("header").offsetHeight);
const opts = () => {
  const m = S[S.mode],
    v = S.view[S.mode];
  return {
    by: S.by,
    size: S.plain ? S.size : 1,
    only: S.only,
    muscles: S.by !== "off",
    bones: true,
    lines: S.lines,
    fl: S.fl,
    legend: S.legend,
    marks: S.marks && !!D.markers,
    emg: S.emg,
    contact: S.contact,
    side: S.side,
    plain: S.plain,
    glow: S.glow,
    names: S.names,
    bump: level().bump,
    fine: level().round ? 1.6 : 1,
    pack: 0.8,
    solid: S.mode === "solid",
    head: S.mode === "solid" ? behind() / room()[1] : 0,
    moving: playing || holding,
    ...m,
    ...v,
    text: readable(m),
    ratio: S.mode === "solid" ? m.ratio || stageRatio() : m.ratio,
    persp: moving() && (S.mode === "solid" || Math.abs(v.el) >= 4 || v.az % 90) ? m.persp : 0,
    sigs: (m.sigs || []).map((i) => sig.get(i)).filter(Boolean),
  };
};

/* the same for a picture that is saved: there is no header of the page in it that needs room */
const forFile = () => {
  const o = opts();
  if (o.head) (o.zoom || 1) < 1.01 ? (o.head = 0) : (o.clear = true);
  return o;
};

/* ---------- drawing ---------- */
const page = $("#page"),
  pen = page.getContext("2d"),
  veil = $("#veil");
let lay = null,
  k = 4,
  raf = 0,
  dirty = null,
  chunk = 4,
  last = 0,
  fineTimer = 0,
  seen = null,
  soft = 1;
/* what this device can do: a browser that draws without the graphics card gets the quick pictures at first */
function gauge() {
  const gl = press.st.gl,
    x = gl.getExtension("WEBGL_debug_renderer_info"),
    name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (!S.detail)
    S.detail = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name) && !window.kinefigureLight ? "quick" : "fine";
  if (window.kinefigureLight) for (const d in DETAIL) DETAIL[d] = { ...DETAIL[d], n: [window.kinefigureLight], save: window.kinefigureLight };
}
const make = (o, t = time) => {
  setFace(S.face);
  return S.mode === "plate" ? plate(D, o, L()) : S.mode === "figure" ? figure(D, o, L()) : film(D, o, L(), t);
};
/* the free space for the picture */
function room() {
  const d = $("#desk"),
    cs = getComputedStyle(d);
  return [
    Math.max(80, d.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)),
    small.matches
      ? Math.max(240, innerHeight * (S.mode === "figure" ? 0.7 : S.mode === "solid" ? 0.5 : 0.56))
      : d.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom),
  ];
}
/* how large the sheet is on the screen */
/* on a computer: a figure as wide as the stage, to scroll through, for small screens and small letters */
/* large: what the person chose, or null. Without a choice, a figure whose letters would get too small to read is shown large. */
let large = null,
  wideNow = false;
function enlarge(on) {
  large = on;
  $("#desk").scrollTop = 0;
}
function fit(W, H) {
  const [aw, ah] = room(),
    /* fitted into the window it would be smaller than on paper (96 pixels to the inch) */
    tiny = Math.min(aw / W, ah / H) < 3.78,
    roomy = S.mode === "figure" && !small.matches && !READER && (large === null ? tiny : large),
    /* on a phone a figure keeps its width, so that its letters stay readable, and the page scrolls */
    wide = S.mode === "figure" && (small.matches || roomy),
    /* large on a computer: a little above the size on paper, 4.4 pixels for a millimetre (own choice) */
    s = wide ? (small.matches ? aw / W : Math.min(aw / W, 4.4)) : Math.max(0.2, Math.min(aw / W, ah / H)),
    w = Math.floor(W * s),
    h = Math.round(H * s),
    r = Math.max(level().least || 1, Math.min(level().ratio, devicePixelRatio || 1));
  if (roomy !== wideNow || $("#desk").classList.contains("scroll") !== roomy) {
    wideNow = roomy;
    $("#desk").classList.toggle("scroll", roomy);
    manual();
  }
  const lb = $("#large");
  if (lb && S.mode === "figure") {
    /* nothing to offer if the whole figure is as large as the large one */
    lb.hidden = READER || small.matches || (!roomy && Math.min(aw / W, ah / H) >= Math.min(aw / W, 4.4) - 0.05);
    lb.textContent = roomy ? "Fit to window" : "Larger";
  }
  const sh = $("#sheet");
  sh.style.width = w + "px";
  sh.style.height = h + "px";
  k = (w * r) / W;
  const pw = Math.round(w * r),
    ph = Math.round(h * r);
  if (page.width !== pw || page.height !== ph) {
    page.width = pw;
    page.height = ph;
  }
  const tall = small.matches && S.mode === "figure" && h > innerHeight * 0.62;
  root.classList.toggle("tall", tall);
  if (tall) root.style.setProperty("--peek", Math.round(h + 38 - innerHeight * 0.4) + "px");
  else root.classList.remove("posing");
  snug();
}
/* On a phone the picture stays in view while the settings are used. A high one would leave them little room. So it gets smaller as it
   reaches the top of the screen, until it takes two fifths of it. A figure with curves keeps its size, and its lower part stays. */
/* the tool has left the screen, or most of it: the reader is in the text below */
const away = () => $("main").getBoundingClientRect().bottom < innerHeight * 0.5;
function snug() {
  const d = $("#desk"),
    sh = $("#sheet"),
    b = $("#play2");
  if (READER) return;
  /* the answer card is fixed to the screen. Held sideways it goes along with the tool when the page moves on to the text below;
     once the tool has left the screen altogether, the answer goes too */
  if (!card.hidden && card.classList.contains("low")) {
    if ($("main").getBoundingClientRect().bottom < 0) return hush();
    card.style.translate = low.matches && scrollY ? `0 ${-scrollY}px` : "";
  } else if (card.style.translate) card.style.translate = "";
  if (!small.matches) {
    /* turned sideways or made wider: nothing of the upright phone stays */
    d.style.top = "";
    sh.style.transform = "";
    if (b) b.hidden = true;
    return;
  }
  const h = sh.offsetHeight,
    H = d.offsetHeight,
    top = $("main").offsetTop,
    /* not on a low screen, such as a phone held sideways: the picture would get too small */
    cut = S.mode === "figure" || innerHeight < 500 ? 0 : Math.max(0, H - Math.round(innerHeight * 0.4)),
    over = cut < 40 ? 0 : Math.max(0, Math.min(cut, scrollY - top));
  d.style.top = S.mode === "figure" || cut < 40 ? "" : -cut + "px";
  sh.style.transformOrigin = "50% 100%";
  sh.style.transform = over ? `scale(${((h - over) / h).toFixed(4)})` : "";
  /* the button to play has gone under the picture */
  if (b)
    b.hidden = !(moving() && D && D.motion && $("#play").getBoundingClientRect().top < d.getBoundingClientRect().bottom - 30);
  if (root.classList.contains("posing") && scrollY < top + (parseFloat(root.style.getPropertyValue("--peek")) || 0) - 4)
    posing(false);
}
function posing(on) {
  on = on && small.matches && S.mode === "figure" && root.classList.contains("tall") && !READER;
  if (on) root.style.setProperty("--keep", Math.round(innerHeight * 0.4) + "px");
  root.classList.toggle("posing", on);
}
function paint() {
  if (!lay) return;
  if (moving()) clock[S.mode] = +time.toFixed(4);
  pen.fillStyle = lay.bg;
  pen.fillRect(0, 0, page.width, page.height);
  compose(new Screen(pen, k), lay, lay.tiles.length ? press.sheet(lay, page.width, page.height) : null);
}
function redraw(kind = "fine") {
  if (!D || !press || window.kinefigureHold) return;
  opening = false;
  dirty = kind;
  seen = null;
  if (!raf) raf = requestAnimationFrame(tick);
  if (kind === "fast") {
    clearTimeout(fineTimer);
    if (!holding) fineTimer = setTimeout(() => redraw("fine"), 170);
  }
}
function tick(now) {
  raf = 0;
  if (!D || !press) return;
  const o = opts();
  if (playing && moving()) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    const [a, b] = D.range;
    if (!holding || S.mode === "solid") {
      time += dt / S[S.mode].slow;
      if (time > b || time < a) time = a + ((((time - a) % (b - a)) + (b - a)) % (b - a));
    }
    lay = make(o);
    fit(lay.W, lay.H);
    adapt(now, 16, 26);
    press.live(D, o, L(), lay, k, chunk);
    paint();
    strip();
    if (pinned && now - told > 90) {
      told = now;
      fresher();
    }
    last = now;
    dirty = null;
    raf = requestAnimationFrame(tick);
    return;
  }
  if (dirty) {
    lay = make(o);
    fit(lay.W, lay.H);
    /* what was marked belongs to the picture before; a pinned answer waits for the new one */
    if (pinned) unveil();
    else if (!card.hidden && card.dataset.of === "picture") hush();
    if (pinned) fresher();
    if (dirty === "fast") {
      const t0 = performance.now();
      press.fast(D, o, L(), lay, k, soft);
      paint();
      /* sharp while turning wherever the device is quick enough */
      const ms = performance.now() - t0;
      if (press.drew) soft = ms > 45 ? Math.max(0.45, soft * 0.8) : ms < 18 ? Math.min(1, soft * 1.25) : soft;
      dirty = null;
      strip();
      return;
    }
    press.plan(D, o, L(), lay, k, level().n);
    dirty = null;
    paint();
    strip();
    chunk = Math.min(chunk, 8);
    last = 0;
  }
  if (press.busy) {
    adapt(now, 20, 45);
    const done = press.work(Math.max(1, Math.round(chunk)));
    if (done) paint();
    last = now;
    raf = requestAnimationFrame(tick);
  } else {
    last = 0;
    settle(o);
  }
}
/* more light samples per frame on a fast graphics card, fewer on a slow one */
function adapt(now, lo, hi) {
  if (!last) return;
  const d = now - last;
  if (d > hi) chunk = Math.max(1, chunk * 0.6);
  else if (d < lo + 4) chunk = Math.min(60, chunk * 1.35 + 0.5);
}
/* the picture is finished: find out which muscle is where, write the names, draw the small samples of the looks */
let idled = "";
function settle(o) {
  look1(o);
  if (lay && seen && complete(lay, o, seen)) paint();
  if (pinned && pinned.kind === "muscle" && seen && seen.id.includes(pinned.n)) {
    shade1("m" + pinned.n, (i) => seen.id[i] === pinned.n, true);
    /* the body may have turned under the answer */
    if (!card.hidden && !small.matches && S.mode !== "solid") {
      const at = card.style.transform.match(/-?[\d.]+/g);
      put1(beside1(), at && at.map(Number));
    }
  }
  if ($("#alt")) $("#alt").textContent = caption();
  /* in a saved page the caption follows what the reader does. Words that the author wrote stay with the kind of picture that was saved */
  if (READER) {
    const w = READER.edited && S.mode === READER.S.mode ? READER.words : caption();
    if ($("#words").textContent !== w) $("#words").textContent = w;
  }
  const id = D.uid + S.part + S.still + S.tint + S.plain;
  if (!READER && idled !== id) {
    idled = id;
    samples();
  }
}
const wide = (s, o) => new Screen(pen, 4).width(s, o);
function look1(o) {
  /* the answer belongs to one layout: a pointer that moves before the new picture is there must not keep the old one */
  if (seen && seen.lay === lay) return seen;
  seen = null;
  if (!lay || dirty || !lay.tiles.length || S.by === "off" || !D.model.muscles.length) return null;
  seen = press.who(D, o, L(), lay, Math.min(1100, page.width));
  seen.lay = lay;
  return seen;
}
/* what a layout can only know once it is clear which muscle is seen where: the names, and what lies in front of the force line */
function complete(l, o, who) {
  const names = l.wants && !l.names,
    tags = l.tagged && !l.tags,
    front = l.tips && l.tips.length && !l.act;
  if (!names && !tags && !front) return false;
  who = who || press.who(D, o, L(), l, 1000);
  if (names) l.names = callouts(who, D, o, L(), l, l.wants.box, { ...l.wants, width: wide });
  if (tags) l.tags = tagsOf(who, D, o, L(), l, { ...l.tagged, width: wide });
  if (front) l.act = onTop(D, o, l, who);
  return true;
}
/* the same for a picture that is about to be saved */
const nameUp = (l, o) => {
  /* the force line is known only once it was drawn */
  if (l.k === "plate" && !l.tips.length) l.under(new Notes(l.bg, wide, true));
  complete(l, o);
  return l;
};
/* opening: the shutter falls once per pose, as on a chronophotographic plate */
async function open() {
  if (window.kinefigureHold) return;
  if (calm.matches || S.mode !== "plate") {
    redraw();
    return;
  }
  opening = true;
  dirty = null;
  if (raf && !playing) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  const o = opts(),
    mine = D;
  o.upto = -1;
  lay = make(o);
  const now = lay;
  fit(lay.W, lay.H);
  lay.tiles.forEach((T) => (T.hide = true));
  press.plan(D, o, L(), lay, k, [S.detail === "quick" ? 1 : 10]);
  paint();
  strip();
  let shown = 0,
    t0 = performance.now();
  while (opening && D === mine && press.busy) {
    if (press.work(S.detail === "quick" ? 1 : 4)) {
      const w = 125 - (performance.now() - t0);
      if (w > 0) await pause(w);
      if (!opening || lay !== now) return;
      t0 = performance.now();
      now.tiles[shown].hide = false;
      o.upto = now.times[now.tiles[shown++].i];
      paint();
    }
    await pause(0);
  }
  if (opening && D === mine) {
    opening = false;
    redraw();
  }
}

/* ---------- the time strip: the movement itself is the ruler ---------- */
const track = $("#track"),
  reel = $("#reel");
let reelKey = "";
/* win: the time that the strip shows, if not the whole file */
let win = null;
const X = (t) => {
    const [p, q] = win || [D.t0, D.t1];
    return ((t - p) / Math.max(1e-6, q - p)) * track.clientWidth;
  },
  T = (x) => {
    const [p, q] = win || [D.t0, D.t1];
    return p + (x / Math.max(1, track.clientWidth)) * (q - p);
  };
/* on a phone a short part of a long recording is only a thumb wide. There the strip shows that part and a little around it,
   so that a moment in it can be found; "Whole file" and the arrows beside the name lead on */
function frameStrip() {
  if (!D || !D.motion) return (win = null);
  const [a, b] = D.range,
    m = 0.18 * (b - a);
  win = small.matches && b - a < 0.4 * (D.t1 - D.t0) ? [Math.max(D.t0, a - m), Math.min(D.t1, b + m)] : null;
}
/* in Film and 3D: the moments that matter in the shown part (a foot lands, the body is lowest, ...), the weightiest six */
function stops() {
  if (!D || !D.motion) return [];
  const [a, b] = D.range;
  return events(D)
    .filter((e) => e.t > a + 1e-3 && e.t < b - 1e-3)
    .sort((p, q) => q.w - p.w)
    .slice(0, 6)
    .map((e) => e.t)
    .sort((p, q) => p - q);
}
function strip() {
  if (!D) return;
  if (!holding) frameStrip();
  sign();
  if (READER) $("#track").hidden = !moving();
  const w = track.clientWidth,
    h = Math.max(30, track.clientHeight),
    r = Math.min(3, devicePixelRatio || 1),
    [a, b] = D.range,
    times = moving() ? stops() : lay ? lay.times : [],
    key = [w, h, r, a, b, D.part, L().id, D.uid, S.part, S.still, times.join(), win ? win.join() : ""].join();
  if (key !== reelKey) {
    reelKey = key;
    reel.width = w * r;
    reel.height = h * r;
    const g = reel.getContext("2d");
    g.scale(r, r);
    const ink = getComputedStyle(root).getPropertyValue("--ink").trim(),
      soft = getComputedStyle(root).getPropertyValue("--soft").trim(),
      low = h - 13,
      s = (low - 9) / D.tall,
      step = Math.max(17, s * Math.min(D.wide, 0.62) * (D.lies ? 3 : 1)),
      n = Math.max(1, Math.floor((w - 14) / step)),
      f = D.fwd;
    g.lineCap = "round";
    g.lineJoin = "round";
    if (D.motion)
      for (let i = 0; i <= n; i++) {
        const x = 7 + ((w - 14) * i) / n,
          t = T(x),
          inside = t >= a - 1e-4 && t <= b + 1e-4,
          L = D.sticks(t),
          c = D.pose(t, true).B[D.root].p;
        for (const near of [0, 1]) {
          g.globalAlpha = inside ? (near ? 1 : 0.45) : near ? 0.3 : 0.16;
          g.strokeStyle = ink;
          g.lineWidth = near ? 1.25 : 1;
          g.beginPath();
          for (const [p, q, sd, top] of L) {
            if ((sd !== "l") !== !!near) continue;
            const u = (v) => x + ((v[0] - c[0]) * f[0] + (v[2] - c[2]) * f[2]) * s,
              y = (v) => low - (v[1] - D.floor) * s;
            g.moveTo(u(p), y(p));
            g.lineTo(u(q), y(q));
            if (top) {
              g.stroke();
              g.beginPath();
              g.arc(u(q), y(q), 0.075 * s, 0, 7);
              g.fillStyle = ink;
              g.fill();
              g.beginPath();
            }
          }
          g.stroke();
        }
      }
    /* the ground under the figures is broken where one repetition or gait cycle ends */
    if (!READER) {
      const now = D.now || D.parts[D.best];
      g.fillStyle = ink;
      D.parts.forEach((p, i) => {
        if (p.kind === "gait" && p.s !== now.s) return;
        g.globalAlpha = i === D.part ? 1 : 0.42;
        const x0 = X(p.a) + 2,
          x1 = X(p.b) - 2;
        if (x1 > x0) g.fillRect(x0, low + 1.5, x1 - x0, 1);
      });
    }
    g.globalAlpha = 1;
    for (const c of D.steps.on) {
      const x0 = Math.max(0, X(Math.max(D.t0, c.a))),
        x1 = Math.min(w, X(Math.min(D.t1, c.b)));
      g.fillStyle = c.s === "l" ? soft : ink;
      g.globalAlpha = c.b < a || c.a > b ? 0.4 : 1;
      g.fillRect(x0, h - (c.s === "l" ? 4 : 9), Math.max(0, x1 - x0), 3);
    }
    g.globalAlpha = 1;
    g.fillStyle = ink;
    for (const t of times) g.fillRect(X(t) - 0.5, 0, 1, 6);
  }
  if (READER) {
    $("#track").hidden = !moving() || !D.motion;
    $("#play").hidden = !moving() || !D.motion;
    head();
    return;
  }
  marks();
  $("#gA").style.left = X(a) + "px";
  $("#gB").style.left = X(b) + "px";
  for (const [id, t] of [
    ["#gA", a],
    ["#gB", b],
  ]) {
    $(id).setAttribute("aria-valuenow", t.toFixed(2));
    $(id).setAttribute("aria-valuetext", t.toFixed(2) + " seconds");
  }
  $("#gA").setAttribute("aria-valuemin", D.t0.toFixed(2));
  $("#gA").setAttribute("aria-valuemax", b.toFixed(2));
  $("#gB").setAttribute("aria-valuemin", a.toFixed(2));
  $("#gB").setAttribute("aria-valuemax", D.t1.toFixed(2));
  $("#track").hidden = !D.motion;
  $("#play").hidden = !moving() || !D.motion;
  const all = Math.abs(a - D.t0) < 1e-6 && Math.abs(b - D.t1) < 1e-6;
  /* the picture counts from the start of the shown part, the file from its own start: the strip names both */
  const lone = !all && !!D.now && called(D.now).thing === "moving part",
    late = Math.abs(a - D.t0) > 1e-6;
  /* on a narrow screen the second half says which clock the first one is */
  $("#span").textContent = D.motion
    ? `${lone ? "The movement, " : ""}${a.toFixed(2)} to ${b.toFixed(2)} s${all || (small.matches && late) ? "" : " of the file"}${
        late ? `, shown as 0 to ${(b - a).toFixed(2)} s` : ""
      }`
    : "No motion yet";
  /* the chosen part with the way to the one before and after it, or the way back to it */
  const now = D.now,
    n = D.parts.length,
    c = called(now || D.parts[D.best]);
  $("#part").hidden = !now;
  root.classList.toggle("ex", !!D.example);
  $("#name").textContent = !now || c.thing === "moving part" ? "" : c.name;
  for (const [id, d, w] of [
    ["#prev", -1, "Previous "],
    ["#next", 1, "Next "],
  ]) {
    $(id).hidden = n < 2;
    $(id).disabled = !now || !D.parts[D.part + d];
    $(id).setAttribute("aria-label", w + c.thing);
  }
  $("#back").hidden = !!now || !n;
  $("#back").textContent = c.thing === "moving part" ? "Back to the movement" : "One " + c.thing;
  $("#all").hidden = !D.motion || all;
  fitMore();
  head();
}
/* the pointer to the text under the tool stands at the end of the row under the strip, but only where it needs no row of its own:
   the picture must not get smaller for it */
function fitMore() {
  const a = $("#toMore");
  if (!a) return;
  a.hidden = true;
  const h = a.parentNode.offsetHeight;
  a.hidden = false;
  a.hidden = a.parentNode.offsetHeight > h + 1;
}
function head() {
  const h = $("#head"),
    one = S.mode === "plate" && S.plate.n === 1 && !READER;
  h.hidden = (!moving() && !one) || !D.motion;
  if (h.hidden) return;
  const t = one && lay ? lay.times[0] : time;
  h.style.left = X(t) + "px";
  h.setAttribute("aria-valuemin", 0);
  h.setAttribute("aria-valuemax", (D.range[1] - D.range[0]).toFixed(2));
  h.setAttribute("aria-valuenow", (t - D.range[0]).toFixed(2));
  /* standing on a moment that matters, the hand says which one */
  const ev = moving() && !playing ? events(D).find((e) => Math.abs(e.t - t) < 0.0051) : null;
  if (ev) h.dataset.ev = ev.say;
  else delete h.dataset.ev;
  /* its name stands in the line of help under the picture */
  if ((ev ? ev.say : "") !== evNow) {
    evNow = ev ? ev.say : "";
    manual();
  }
  h.setAttribute("aria-valuetext", secs(t) + " after the start" + (ev ? ", " + ev.say[0].toLowerCase() + ev.say.slice(1) : ""));
}
/* to another moment by a key: hundredths of a second, with Shift tenths */
function shiftTime(d) {
  if (!D || !D.motion) return;
  const one = S.mode === "plate" && S.plate.n === 1 && !READER,
    [a, b] = D.range,
    put = (t) => Math.max(a, Math.min(b, d === -Infinity ? a : d === Infinity ? b : t + d));
  if (one) {
    S.plate.at = put(lay ? lay.times[0] : (a + b) / 2);
    redraw("fine");
    sync();
  } else if (moving()) {
    if (playing) play(false);
    time = put(time);
    redraw("fine");
    head();
  }
}
function setRange(a, b, done) {
  a = Math.max(D.t0, Math.min(a, D.t1 - 0.02));
  b = Math.min(D.t1, Math.max(b, a + 0.02));
  /* an answer about a moment of the part before would be wrong for the new one */
  if (pinned && (Math.abs(a - D.range[0]) > 1e-9 || Math.abs(b - D.range[1]) > 1e-9)) hush();
  D.range = [a, b];
  D.part = D.partAt(a, b);
  S.range = [a, b];
  time = Math.max(a, Math.min(b, time));
  if (done) frameStrip();
  if (done) sync();
  redraw(done ? "fine" : "fast");
}
/* moments chosen by hand: one mark each, to drag or to move with the arrow keys */
function marks() {
  const M = S[S.mode],
    box = $("#marks"),
    on = !READER && D.motion && !moving() && M.pace === "own" && lay && lay.times.length > 1,
    n = on ? lay.times.length : 0;
  root.classList.toggle("byhand", !!on);
  while (box.children.length > n) box.lastChild.remove();
  while (box.children.length < n) box.append(mark(box.children.length));
  [...box.children].forEach((e, i) => {
    const t = lay.times[i] - D.range[0];
    e.style.left = X(lay.times[i]) + "px";
    e.setAttribute("aria-label", "Pose " + (i + 1));
    e.setAttribute("aria-valuemin", 0);
    e.setAttribute("aria-valuemax", (D.range[1] - D.range[0]).toFixed(2));
    e.setAttribute("aria-valuenow", t.toFixed(2));
    e.setAttribute("aria-valuetext", t.toFixed(2) + " seconds after the start");
  });
}
function mark(i) {
  const e = el("div", { class: "mark", role: "slider", tabindex: 0 }),
    put = (t, how) => {
      const M = S[S.mode],
        [a, b] = D.range,
        gap = 0.004,
        lo = i ? M.own[i - 1] + gap : 0,
        hi = i + 1 < M.own.length ? M.own[i + 1] - gap : 1;
      M.own[i] = Math.max(lo, Math.min(hi, (t - a) / (b - a)));
      redraw(how);
    };
  e.addEventListener("pointerdown", (d) => {
    d.preventDefault();
    d.stopPropagation();
    e.setPointerCapture(d.pointerId);
    holding = true;
    const box = track.getBoundingClientRect(),
      off = d.clientX - box.left - X(lay.times[i]),
      move = (m) => put(T(m.clientX - box.left - off), "fast"),
      up = () => {
        e.removeEventListener("pointermove", move);
        holding = false;
        redraw("fine");
      };
    e.addEventListener("pointermove", move);
    e.addEventListener("pointerup", up, { once: true });
    e.addEventListener("pointercancel", up, { once: true });
  });
  e.addEventListener("keydown", (k) => {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[k.key];
    if (!d) return;
    k.preventDefault();
    put(lay.times[i] + d * (k.shiftKey ? 0.1 : 0.01), "fine");
  });
  return e;
}
/* moments placed by hand stay at their times when an end of the shown part is moved; a mark that falls outside goes to that end */
function keepOwn(r) {
  const [a, b] = D.range;
  for (const m of ["plate", "figure"]) {
    const M = S[m];
    if (M.pace !== "own" || !M.own) continue;
    M.own = M.own.map((x) => Math.max(0, Math.min(1, (a + x * (b - a) - r[0]) / Math.max(1e-6, r[1] - r[0]))));
  }
}
/* to another part, for example the next repetition */
function goPart(i) {
  const p = D.parts[i];
  if (!p) return;
  setRange(p.a, p.b, true);
  curvesFor();
}
function grips() {
  if (!READER)
    for (const [id, i] of [
      ["#gA", 0],
      ["#gB", 1],
    ]) {
      const g = $(id);
      g.addEventListener("pointerdown", (e) => {
        const box = track.getBoundingClientRect(),
          x0 = e.clientX,
          /* where the hand of the moment stands on this end, the end answers only on its white handle, or clearly outside
             the line: everything else moves the moment */
          hand = $("#head").hidden ? null : parseFloat($("#head").style.left),
          line = X(D.range[i]),
          out = i === 0 ? line - (x0 - box.left) : x0 - box.left - line,
          onHandle = out > -2 && out < g.offsetWidth / 2 + 2 && e.clientY - box.top < 24;
        /* a finger is broader than a pointer: under it, such an end answers on its handle alone */
        if (hand !== null && Math.abs(hand - line) < 10 && !onHandle && (e.pointerType === "touch" || out < 7)) return;
        e.preventDefault();
        e.stopPropagation();
        g.setPointerCapture(e.pointerId);
        holding = true;
        let far = e.pointerType !== "touch";
        const move = (e) => {
            /* a finger has to go sideways first; one that scrolls the page moves nothing */
            if (!far && Math.abs(e.clientX - x0) < 8) return;
            far = true;
            let t = T(e.clientX - box.left);
            for (const h of [...D.steps.hits.map((x) => x.t), ...D.parts.flatMap((p) => [p.a, p.b])])
              if (Math.abs(X(h) - X(t)) < 7) {
                t = h;
                break;
              }
            const r = D.range.slice();
            r[i] = t;
            if (i === 0 && t > r[1] - 0.05) r[0] = r[1] - 0.05;
            if (i === 1 && t < r[0] + 0.05) r[1] = r[0] + 0.05;
            keepOwn(r);
            setRange(...r, false);
          },
          up = () => {
            g.removeEventListener("pointermove", move);
            holding = false;
            setRange(...D.range, true);
            sync();
          };
        g.addEventListener("pointermove", move);
        g.addEventListener("pointerup", up, { once: true });
        g.addEventListener("pointercancel", up, { once: true });
      });
      g.addEventListener("keydown", (e) => {
        const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const r = D.range.slice();
        r[i] += d * (e.shiftKey ? 0.1 : 0.01);
        keepOwn(r);
        setRange(...r, true);
        sync();
      });
    }
  $("#head").addEventListener("keydown", (e) => {
    const d = {
      ArrowLeft: -0.01,
      ArrowDown: -0.01,
      ArrowRight: 0.01,
      ArrowUp: 0.01,
      PageDown: -0.1,
      PageUp: 0.1,
      Home: -Infinity,
      End: Infinity,
    }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    shiftTime(e.shiftKey ? d * 10 : d);
  });
  /* inside the range: moves the whole range, or the moment that the film shows */
  track.addEventListener("pointerdown", (e) => {
    if (!D || !D.motion) return;
    /* no text is marked and nothing is dragged away while the strip is used: either would end the hold on the pointer */
    if (e.pointerType === "mouse") e.preventDefault();
    const box = track.getBoundingClientRect(),
      x0 = e.clientX,
      r0 = D.range.slice(),
      t0 = T(x0 - box.left),
      /* a tap on another repetition, or next to it, chooses it */
      far = (p) => Math.max(p.a - t0, t0 - p.b, 0),
      near = D.parts.filter((p) => !D.now || p.s === D.now.s).sort((p, q) => far(p) - far(q))[0],
      other = READER || !D.now || !near || (t0 >= r0[0] && t0 <= r0[1]) ? -1 : D.parts.indexOf(near);
    track.setPointerCapture(e.pointerId);
    if (other >= 0 && other !== D.part) {
      let dragged = false;
      const watch = (m) => (dragged = dragged || Math.abs(m.clientX - x0) > 6);
      track.addEventListener("pointermove", watch);
      track.addEventListener(
        "pointerup",
        () => {
          track.removeEventListener("pointermove", watch);
          if (!dragged) goPart(other);
        },
        { once: true },
      );
      return;
    }
    const go = (e) => {
        if (S.mode === "plate" && S.plate.n === 1 && !READER) {
          S.plate.at = Math.max(D.range[0], Math.min(D.range[1], T(e.clientX - box.left)));
          holding = true;
          redraw("fast");
        } else if (moving()) {
          hush();
          time = Math.max(D.range[0], Math.min(D.range[1], T(e.clientX - box.left)));
          /* close to a moment that matters, the hand stops on it */
          if (!playing) for (const t of stops()) if (Math.abs(X(t) - X(time)) < 6) time = t;
          if (!playing) redraw("fast");
          head();
        } else if (!READER && Math.abs(e.clientX - x0) > 3) {
          holding = true;
          let d = T(e.clientX - box.left) - T(x0 - box.left);
          d = Math.max(D.t0 - r0[0], Math.min(D.t1 - r0[1], d));
          setRange(r0[0] + d, r0[1] + d, false);
        }
      },
      up = () => {
        track.removeEventListener("pointermove", go);
        if (holding) {
          holding = false;
          S.mode === "plate" && S.plate.n === 1 ? redraw("fine") : setRange(...D.range, true);
          sync();
        }
      };
    go(e);
    track.addEventListener("pointermove", go);
    track.addEventListener("pointerup", up, { once: true });
    track.addEventListener("pointercancel", up, { once: true });
  });
  if (!READER) {
    $("#large").onclick = () => {
      enlarge(!wideNow);
      redraw("fine");
    };
    $("#prev").onclick = () => goPart(D.part - 1);
    $("#next").onclick = () => goPart(D.part + 1);
    $("#back").onclick = () => goPart(D.best);
  }
  if (!READER)
    $("#all").onclick = () => {
      setRange(D.t0, D.t1, true);
      sync();
      curvesFor();
    };
  $("#play").onclick = () => play(!playing);
  if ($("#play2")) $("#play2").onclick = () => play(!playing);
  if (!READER) {
    addEventListener("scroll", snug, { passive: true });
    /* the row of poses comes into view while its settings are used */
    for (const k of ["pointerdown", "focusin"])
      $("#panel").addEventListener(k, (e) =>
        posing(
          !!e.target.closest("[data-t=Poses], [data-t=View], [data-t=Look], [data-t=Muscles], [data-t=Forces], [data-t=Extras]"),
        ),
      );
  }
}
function play(on) {
  playing = on && moving() && !!D && !!D.motion;
  loose();
  for (const b of [$("#play"), $("#play2")])
    if (b) {
      b.setAttribute("aria-label", playing ? "Stop" : "Play");
      b.classList.toggle("on", playing);
    }
  last = 0;
  if (playing) {
    clearTimeout(fineTimer);
    if (!raf) raf = requestAnimationFrame(tick);
  } else redraw("fine");
}

/* ---------- turning, coming closer, and asking the picture what is what ---------- */
const sheet = $("#sheet"),
  card = $("#card"),
  hair = $("#hair");
const V = () => S.view[S.mode],
  /* the part of the page that holds the body */
  field = () => (lay && lay.body) || (lay ? [0, 0, lay.W, lay.H] : [0, 0, 1, 1]);
const spot = (e) => {
  const r = page.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * lay.W, ((e.clientY - r.top) / r.height) * lay.H];
};
/* the muscle that is seen at a place of the page, in the pose that is seen there */
function muscleAt(x, y) {
  const w = look1(opts());
  if (!w || !lay) return null;
  const i = Math.floor((x / lay.W) * w.w),
    j = Math.floor((y / lay.H) * w.h);
  if (i < 0 || j < 0 || i >= w.w || j >= w.h) return null;
  /* a thin tendon is easy to miss: the nearest muscle within three pixels counts, but never through another one */
  for (let r = 0; r <= 3; r++)
    for (let b = -r; b <= r; b++)
      for (let a = -r; a <= r; a++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        const n = (j + b) * w.w + i + a,
          m = w.id[n];
        if (i + a < 0 || i + a >= w.w || !m) continue;
        const T = lay.tiles[w.pose[n] - 1];
        /* after the muscles come the tendons that several muscles share */
        const all = D.model.muscles;
        return {
          m: all[m - 1] || null,
          tendon: all[m - 1] ? null : D.body.flesh.tendons[m - 1 - all.length],
          n: m,
          i: T.i,
          t: T.t,
          r,
        };
      }
  return null;
}
/* the ground force under the pointer: the arrow of a pose, or a line between the poses */
function forceAt(x, y) {
  const F = lay && lay.force;
  if (!F) return null;
  const [a, b] = D.range,
    near = (t, slack, bold = false) => {
      let best = null;
      for (const f of D.forcesAt(t)) {
        const p = F.pt(f.P, t),
          q = F.pt(add(f.P, mulS(f.F, F.kF)), t),
          dx = q[0] - p[0],
          dy = q[1] - p[1],
          l = dx * dx + dy * dy,
          u = l ? Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / l)) : 0,
          d = Math.hypot(p[0] + u * dx - x, p[1] + u * dy - y);
        if (d < slack && (!best || d < best.d)) best = { f, t, d, bold };
      }
      return best;
    };
  let hit = null;
  for (const t of lay.times) {
    const h = near(t, lay.W / 200, true);
    if (h && (!hit || h.d < hit.d)) hit = h;
  }
  if (hit || S.mode !== "plate" || S.plate.n < 2) return hit;
  const dt = stepOf(b - a);
  for (let t = a; t <= b + 1e-9; t += dt) {
    const h = near(t, lay.W / 420);
    if (h && (!hit || h.d < hit.d)) hit = h;
  }
  return hit;
}
const sideWord = { r: "right", l: "left" };
const hasLegs = () => Object.keys(D.model.bodies).some((b) => /femur|thigh|tibia|shank|calcn|foot/i.test(b));
const secs = (t) => (t - D.range[0]).toFixed(2) + " s";
/* a moment in words. Where the shown part begins later than the file, the words say which start is meant */
const when = (t) => (Math.abs(D.range[0] - D.t0) > 1e-6 ? secs(t) + " after the start" : "at " + secs(t));
const lasts = (s) => (s < 0.1 ? Math.round(s * 1000) + " ms" : +s.toFixed(2) + " s");
function tell(m, t) {
  const n = muscleName(base(m.n)),
    s = sideWord[sideOf(m.n)],
    A = bandsOf(D, opts()),
    c = A && A.A.map[m.n],
    v = c ? valueAt(A.A.T, c, t) : NaN;
  return {
    name: n + (s ? ", " + s : ""),
    value: !A
      ? ""
      : !isFinite(v)
        ? c
          ? "no value"
          : "no value in the file"
        : !A.force
          ? "activation " + v.toFixed(2)
          : (A.word === "muscle force" ? "" : A.word + " ") + newton(v, A.max),
    none: !!A && !c,
    curve: c ? (u) => (valueAt(A.A.T, c, u) || 0) / A.max : null,
  };
}
/* a small curve with the moment that was asked for */
function small1(f, t, tinted, top = 1, old) {
  const w = 208,
    h = 44,
    r = 2,
    c = old || el("canvas", { width: w * r, height: h * r }),
    g = c.getContext("2d"),
    [a, b] = D.range,
    X = (u) => 4 + ((w - 8) * (u - a)) / (b - a || 1),
    Y = (v) => h - 3 - (h - 8) * Math.max(0, Math.min(1, v / top)),
    q = L(),
    cs = getComputedStyle(card),
    N = 160;
  g.setTransform(r, 0, 0, r, 0, 0);
  g.clearRect(0, 0, w, h);
  if (!old && moving() && D.motion) {
    /* in the film and in 3D the line on the small curve moves the time */
    c.className = "drag";
    const go = (e) => {
      const q = c.getBoundingClientRect();
      time = Math.max(a, Math.min(b, a + ((b - a) * (((e.clientX - q.left) / q.width) * w - 4)) / (w - 8)));
      redraw("fast");
    };
    c.onpointerdown = (e) => {
      if (playing) play(false);
      c.setPointerCapture(e.pointerId);
      holding = true;
      go(e);
    };
    c.onpointermove = (e) => c.hasPointerCapture(e.pointerId) && go(e);
    c.onpointerup = c.onpointercancel = () => {
      holding = false;
      redraw();
    };
  }
  const P = [...Array(N + 1)].map((_, i) => {
    const u = a + ((b - a) * i) / N;
    return [X(u), Y(f(u))];
  });
  g.beginPath();
  g.moveTo(X(a), Y(0));
  P.forEach((p) => g.lineTo(...p));
  g.lineTo(X(b), Y(0));
  g.closePath();
  if (tinted) {
    const G = g.createLinearGradient(0, Y(0), 0, Y(top));
    for (let i = 0; i <= 16; i++) G.addColorStop(i / 16, q.sc.css(i / 16));
    g.fillStyle = G;
  } else g.fillStyle = q.force;
  g.fill();
  g.strokeStyle = cs.color;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(X(a), Y(0));
  g.lineTo(X(b), Y(0));
  g.stroke();
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(X(t), 1);
  g.lineTo(X(t), h - 1);
  g.stroke();
  return c;
}
/* dims everything but one muscle in all poses, or everything but one pose */
let veiled = "";
function shade1(key, keep, edge) {
  if (veiled === key) return;
  veiled = key;
  const w = seen,
    g = veil.getContext("2d");
  if (!key || !w) {
    veil.hidden = true;
    return;
  }
  const I = g.createImageData(w.w, w.h),
    d = I.data,
    q = L(),
    rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
    bg = rgb(q.bg),
    ink = rgb(q.ink),
    dim = q.id === "black" ? 0.62 : 0.68,
    { pose } = w,
    W = w.w,
    H = w.h,
    on = new Uint8Array(W * H);
  let x0 = W,
    x1 = 0,
    y0 = H,
    y1 = 0;
  for (let i = 0, y = 0; y < H; y++)
    for (let x = 0; x < W; x++, i++) {
      if (!pose[i]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (keep(i)) on[i] = 1;
    }
  /* the shade covers the bodies and all that lies between them, and fades out around them */
  const soft = 0.022 * W,
    out = (v, a, b) => Math.max(0, a - v, v - b) / soft,
    fx = Float32Array.from({ length: W }, (_, x) => Math.max(0, 1 - out(x, x0, x1)));
  for (let y = 1; y < H - 1; y++) {
    const fy = Math.max(0, 1 - out(y, y0, y1));
    if (!fy) continue;
    for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) {
      if (!fx[x]) continue;
      /* the edge is smooth: the share of the nine neighbours that belong to the muscle */
      const c =
          (on[i - W - 1] +
            on[i - W] +
            on[i - W + 1] +
            on[i - 1] +
            on[i] +
            on[i + 1] +
            on[i + W - 1] +
            on[i + W] +
            on[i + W + 1]) /
          9,
        e = edge ? Math.min(1, 3.6 * c * (1 - c)) : 0,
        a = dim * (1 - c) * fx[x] * fy,
        A = e + a * (1 - e),
        k = 4 * i;
      if (A <= 0) continue;
      for (let j = 0; j < 3; j++) d[k + j] = (ink[j] * e + bg[j] * a * (1 - e)) / A;
      d[k + 3] = 255 * A;
    }
  }
  const c = (shade1.c = shade1.c || document.createElement("canvas"));
  c.width = W;
  c.height = H;
  c.getContext("2d").putImageData(I, 0, 0);
  veil.width = page.width;
  veil.height = page.height;
  g.drawImage(c, 0, 0, veil.width, veil.height);
  /* names, scale and clock keep their strength */
  if (edge && S.mode !== "figure") {
    const f = veil.width / lay.W;
    if (lay.words) lay.words(new Screen(g, f));
    else if (lay.keep) for (const [x, y, a, b] of lay.keep()) g.clearRect(x * f, y * f, a * f, b * f);
  }
  veil.hidden = false;
}
const unveil = () => {
  shade1("");
  hair.hidden = true;
};
/* the picture moves on: a pinned muscle keeps its answer, everything else is taken away */
function loose() {
  if (pinned && pinned.kind === "muscle") unveil();
  else hush();
}
let told = 0;
/* the numbers of a pinned muscle for the moment that is shown now */
function fresher() {
  if (!pinned || pinned.kind !== "muscle") return;
  if (moving()) pinned.t = time;
  const f = card.querySelector(".facts"),
    c = f && f.querySelector("canvas"),
    w = f && f.querySelector("p span");
  if (!f) return;
  if (!c || !w || pinned.tendon) return f.replaceChildren(...aboutMuscle(pinned));
  const q = tell(pinned.m, pinned.t);
  w.textContent = [q.value, when(pinned.t)].filter(Boolean).join(q.value && when(pinned.t).startsWith("at") ? " " : ", ");
  if (q.curve) small1(q.curve, pinned.t, S.by !== "one", 1, c);
}
/* the answer to a question: beside the pointer, or on a phone at the lower edge of the screen */
let pinned = null;
function answer(e, parts, pin) {
  card.replaceChildren(el("div", { class: "facts" }, ...parts.facts), ...(parts.more || []));
  card.dataset.of = "picture";
  card.hidden = false;
  card.classList.toggle("pinned", !!pin);
  card.classList.toggle("slim", !!parts.slim);
  const phone = small.matches || low.matches;
  if (!e && !phone) e = beside1();
  /* where it stood until now */
  const at = !card.classList.contains("low") && /translate\(([-\d.]+)px, ?([-\d.]+)px\)/.exec(card.style.transform),
    now = at ? [+at[1], +at[2] - $("#desk").scrollTop] : null;
  /* where its muscle cannot be found just now, a card that already has a place keeps it */
  if (!e && !phone && now) return;
  if (phone || !e) {
    /* on a phone the answer has a place of its own: under the picture, or beside it when the phone is held sideways */
    card.style.transform = "";
    card.classList.toggle("low", true);
    carded(true);
    return;
  }
  card.classList.remove("low");
  /* an answer about a muscle or a force stays where it stands as long as it covers nothing; one about a moment of the curves
     follows the pointer */
  put1(e, parts.slim ? null : now, parts.slim);
}
/* to a free place; if it stands well where it is (now), it stays there */
function put1(e, now, slim) {
  if (!e) return;
  const [x, y] = freeSpot(e, card.offsetWidth, card.offsetHeight, slim, now);
  card.style.transform = `translate(${Math.round(x)}px,${Math.round(y + $("#desk").scrollTop)}px)`;
}
/* The place for a card of w x h pixels: near the question, but beside the body, the names, the colour scale, the clock and the
   curves wherever the page has room for that. */
function freeSpot(e, w, h, slim, now) {
  const d = $("#desk").getBoundingClientRect(),
    r = page.getBoundingClientRect(),
    C = 8,
    nx = Math.ceil(d.width / C),
    ny = Math.ceil(d.height / C),
    G = new Float32Array((nx + 1) * (ny + 1)),
    cell = new Float32Array(nx * ny),
    ox = r.left - d.left,
    oy = r.top - d.top,
    f = r.width / lay.W,
    mark = ([x, y, a, b], v) => {
      for (let j = Math.max(0, Math.floor((oy + y * f) / C)); j <= Math.min(ny - 1, (oy + (y + b) * f) / C); j++)
        for (let i = Math.max(0, Math.floor((ox + x * f) / C)); i <= Math.min(nx - 1, (ox + (x + a) * f) / C); i++)
          cell[j * nx + i] = Math.max(cell[j * nx + i], v);
    },
    s = seen;
  let bx0 = d.width,
    bx1 = 0;
  if (s && s.lay === lay)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = Math.floor((((i + 0.5) * C - ox) / r.width) * s.w),
          b = Math.floor((((j + 0.5) * C - oy) / r.height) * s.h);
        if (a < 0 || b < 0 || a >= s.w || b >= s.h) continue;
        const q = b * s.w + a;
        if (s.pose[q] || s.id[q]) {
          cell[j * nx + i] = 1;
          bx0 = Math.min(bx0, i * C);
          bx1 = Math.max(bx1, (i + 1) * C);
        }
      }
  for (const q of lay.keep ? lay.keep() : []) mark(q, q[4] || 5);
  for (let j = 0; j < ny; j++)
    for (let i = 0, a = 0; i < nx; i++) {
      a += cell[j * nx + i];
      G[(j + 1) * (nx + 1) + i + 1] = G[j * (nx + 1) + i + 1] + a;
    }
  const over = (x, y) => {
      const c = (v, m) => Math.max(0, Math.min(m, Math.round(v / C))),
        [a, b, u, v] = [c(x, nx), c(y, ny), c(x + w, nx), c(y + h, ny)];
      return G[v * (nx + 1) + u] - G[b * (nx + 1) + u] - G[v * (nx + 1) + a] + G[b * (nx + 1) + a];
    },
    px = e.clientX - d.left,
    py = e.clientY - d.top,
    top = S.mode === "solid" ? behind() : 0,
    X = [px + 18, px - w - 18, bx1 + 14, bx0 - w - 14, 8, d.width - w - 8, ox + r.width + 6, ox - w - 6],
    Y = [py + 18, py - h - 18, py - h / 2, top + 8, d.height - h - 30, (d.height - h) / 2],
    under = (x, y) => px > x - 6 && px < x + w + 6 && py > y - 6 && py < y + h + 6;
  if (
    now &&
    !under(...now) &&
    now[0] >= 0 &&
    now[1] >= top &&
    now[0] + w <= d.width &&
    now[1] + h <= d.height &&
    over(...now) * C * C < 0.03 * w * h
  )
    return now;
  /* in 3D the body is turned and may be anywhere: the first corner in which the answer covers nothing, the lower left one first */
  if (S.mode === "solid") {
    const corners = [
      [24, d.height - h - 52],
      [d.width - w - 24, top + 16],
      [d.width - w - 24, d.height - h - 52],
      [24, top + 16],
    ].filter((c) => !under(...c));
    corners.sort((p, q) => Math.round(over(...p) / 12) - Math.round(over(...q) / 12));
    if (corners.length) return corners[0];
  }
  /* and every other place, in steps of two cells */
  for (let x = 6; x < d.width - w - 6; x += 2 * C) X.push(x);
  for (let y = top + 6; y < d.height - h - 6; y += 2 * C) Y.push(y);
  let best = null;
  for (const x0 of X)
    for (const y0 of Y) {
      const x = Math.max(6, Math.min(d.width - w - 6, x0)),
        y = Math.max(top + 4, Math.min(d.height - h - 6, y0));
      /* never under the pointer itself */
      if (under(x, y)) continue;
      const far = Math.hypot(Math.max(x - px, 0, px - x - w), Math.max(y - py, 0, py - y - h)),
        c = over(x, y) * C * C * 0.02 + far * (slim ? 0.05 : 0.45);
      /* a figure as wide as the stage has no margin for the answer: there it stays near the pointer */
      if (slim && ox < w * 0.6 && far > 200) continue;
      if (!best || c < best[2]) best = [x, y, c];
    }
  /* where every place covers something, the answer does not wander: it moves only to a place that covers clearly less */
  if (best && now && !slim && !under(...now) && now[0] >= 0 && now[1] >= top && now[0] + w <= d.width && now[1] + h <= d.height)
    if (over(...now) <= over(best[0], best[1]) * 1.25 + 6) return now;
  return best || [6, 6];
}
/* without a pointer the answer stands beside the muscle */
function beside1() {
  const w = seen,
    m = pinned && pinned.n,
    r = page.getBoundingClientRect();
  let n = 0,
    x = 0,
    y = 0;
  if (w && m)
    for (let i = 0; i < w.id.length; i++)
      if (w.id[i] === m) {
        n++;
        x += i % w.w;
        y += Math.floor(i / w.w);
      }
  return n ? { clientX: r.left + (x / n / w.w) * r.width, clientY: r.top + (y / n / w.h) * r.height } : null;
}
function hush() {
  pinned = null;
  card.hidden = true;
  card.classList.remove("pinned");
  carded(false);
  unveil();
}
/* on an upright phone, in Film and 3D, the picture makes room under itself for the answer */
function carded(on) {
  /* held sideways, the answer stands on the foot of the settings: they end above it, so that all of them can still be reached */
  root.style.setProperty(
    "--foot",
    on && low.matches && !card.hidden && card.classList.contains("low") ? card.offsetHeight + "px" : "0px",
  );
  on = on && small.matches && !card.hidden;
  if (on) root.style.setProperty("--card", card.offsetHeight + "px");
  if (root.classList.contains("carded") === on) return;
  root.classList.toggle("carded", on);
  snug();
}
const lines = (name, ...l) => el("p", {}, el("b", { text: name }), ...l.filter(Boolean).map((t) => el("span", { text: t })));
function aboutMuscle(hit) {
  if (hit.tendon) return [lines(hit.tendon.name + ", " + sideWord[hit.tendon.side], hit.tendon.of)];
  const q = tell(hit.m, hit.t);
  return [
    lines(
      q.name,
      q.none ? q.value : [q.value, when(hit.t)].filter(Boolean).join(q.value && when(hit.t).startsWith("at") ? " " : ", "),
    ),
    q.curve && D.motion ? small1(q.curve, hit.t, S.by !== "one") : null,
  ].filter(Boolean);
}
function aboutForce(hit) {
  const f = hit.f,
    s = sideWord[f.s],
    n = (u) => D.forcesAt(u).reduce((q, x) => q + (x.s === f.s && x.foot === f.foot ? Math.hypot(...x.F) : 0), 0);
  return [
    lines(
      (f.foot ? "Ground reaction force" : "Force") + (s ? ", " + s + (f.foot ? " foot" : "") : ""),
      `${Math.round(Math.hypot(...f.F))} N${when(hit.t).startsWith("at") ? " " : ", "}${when(hit.t)}`,
    ),
    small1(n, hit.t, false, D.maxForce()),
  ];
}
/* the moment under the pointer on the curves of a figure: one line through all of them, and the pose that stands there */
function aboutMoment(x, P) {
  const [a, b] = D.range,
    [ml, pw, , y1] = lay.span,
    t = Math.max(a, Math.min(b, a + ((b - a) * (x - ml)) / pw)),
    pc = S.figure.axis === "percent",
    r = page.getBoundingClientRect(),
    u = r.width / lay.W,
    v = (y) => (y / lay.H) * r.height;
  hair.hidden = false;
  hair.style.transform = `translate(${lay.X(t) * u}px,${v(lay.span[2])}px)`;
  hair.style.height = v(y1 - lay.span[2]) + "px";
  let near = -1;
  lay.times.forEach((s, i) => {
    if (Math.abs(lay.X(s) - lay.X(t)) < 1.6 && (near < 0 || Math.abs(s - t) < Math.abs(lay.times[near] - t))) near = i;
  });
  if (near >= 0 && look1(opts())) shade1("pose" + near, (i) => seen.pose[i] === near + 1);
  else shade1("");
  const row = [];
  for (const q of lay.panels) {
    if (q.rows) {
      if (q !== P) continue;
      const i = Math.max(0, Math.min(q.rows.length - 1, Math.floor(((P.at - q.r[1]) / q.r[3]) * q.rows.length))),
        y = q.rows[i].y;
      const v = y[Math.round(((t - a) / (b - a || 1)) * (y.length - 1))],
        B = bandsOf(D, opts());
      row.push([q.rows[i].name, !isFinite(v) ? "no value" : B.force ? newton(v * B.max, B.max) : v.toFixed(2)]);
      continue;
    }
    const w = (q.sides || Object.keys(q.s.sides))
      .map((s) => {
        const v = D.val(q.s, s, t);
        return isFinite(v) ? (sideWord[s] ? sideWord[s] + " " : "") + fmt(+v.toPrecision(3)) + (q.s.u ? " " + q.s.u : "") : null;
      })
      .filter(Boolean);
    if (w.length) row.push([q.s.t, w.join(", ")]);
  }
  return [
    el(
      "p",
      {},
      el("b", {
        text: (when(t).startsWith("at") ? secs(t) : when(t)) + (pc ? `, ${Math.round(((t - a) / (b - a || 1)) * 100)} %` : ""),
      }),
    ),
    el("dl", {}, ...row.flatMap(([n, w]) => [el("dt", { text: n }), el("dd", { text: w })])),
  ];
}
/* what is at a place: a moment on the curves, a muscle, a force, or nothing */
function ask(e) {
  const [x, y] = spot(e);
  if (S.mode === "figure" && lay.panels && lay.panels.length) {
    const P = lay.panels.find((p) => y >= p.r[1] - 5 && y <= p.r[1] + p.r[3] + 1);
    if (P && x >= P.r[0] - 1 && x <= P.r[0] + P.r[2] + 1) return { kind: "moment", x, P: Object.assign(P, { at: y }) };
  }
  const f = forceAt(x, y),
    m = muscleAt(x, y);
  if (f && (!m || (finger.matches ? m.r > 0 : f.bold && f.d < lay.W / 700))) return { kind: "force", ...f };
  return m ? { kind: "muscle", ...m } : null;
}
function hover(e) {
  if (!lay || holding || opening || playing || pinned || card.classList.contains("busy")) return;
  const h = ask(e);
  sheet.classList.toggle("on", !!h && h.kind === "muscle");
  if (!h) {
    card.hidden = true;
    carded(false);
    unveil();
    return;
  }
  show1(e, h);
}
function show1(e, h, pin) {
  if (h.kind !== "moment") hair.hidden = true;
  if (h.kind === "muscle") {
    shade1("m" + h.n, (i) => seen.id[i] === h.n, true);
    answer(e, { facts: aboutMuscle(h), more: pin ? deeds(h) : [] }, pin);
  } else if (h.kind === "force") {
    shade1("");
    answer(e, { facts: aboutForce(h) }, pin);
  } else answer(e, { facts: aboutMoment(h.x, h.P), slim: true }, pin);
}
/* what can be done with a muscle */
function deeds(h) {
  if (h.tendon) return [el("button", { type: "button", class: "x", "aria-label": "Close", onclick: hush })];
  const b = base(h.m.n),
    kind = S.by === "force" && D.mforce ? "mforce" : "activation",
    id = kind + ":" + b,
    M = S.mode === "film" ? S.film : S.figure,
    has = M.sigs.includes(id),
    act = (text, f) =>
      el("button", {
        type: "button",
        text,
        onclick: () => {
          f();
          hush();
          redraw();
          sync();
        },
      });
  return [
    el(
      "div",
      { class: "deeds" },
      act(S.only.length ? "Show all muscles" : "Show only this muscle", () => (S.only = S.only.length ? [] : [b])),
      sig.has(id) && !READER
        ? act(
            has ? "Take its curve away" : S.mode === "plate" || S.mode === "solid" ? "Add it to Curves" : "Add its curve",
            () => {
              has ? M.sigs.splice(M.sigs.indexOf(id), 1) : M.sigs.push(id);
              chosen = true;
              if (!has && S.mode !== "film" && S.mode !== "figure") brief("Added to Curves.", "Show", () => setMode("figure"));
            },
          )
        : null,
    ),
    el("button", { type: "button", class: "x", "aria-label": "Close", onclick: hush }),
  ];
}
function choose(e) {
  if (playing) play(false);
  const h = ask(e);
  if (!h) return hush();
  pinned = h;
  show1(e, h, true);
}
/* with the keyboard: Enter goes through the muscles that are seen, the most active one first */
let round = -1;
function next1(d) {
  const w = look1(opts());
  if (!w) return;
  const n = new Map();
  for (let i = 0; i < w.id.length; i++) if (w.id[i]) n.set(w.id[i], (n.get(w.id[i]) || 0) + 1);
  const A = shades(D, opts()),
    t = lay.times[lay.times.length >> 1],
    l = [...n]
      .filter(([m, c]) => c > 40 && m <= D.model.muscles.length)
      .map(([m]) => ({
        m,
        v: (A && A.A.map[D.model.muscles[m - 1].n] && valueAt(A.A.T, A.A.map[D.model.muscles[m - 1].n], t)) || 0,
      }))
      .sort((a, b) => b.v - a.v || a.m - b.m);
  if (!l.length) return;
  round = (round + d + l.length) % l.length;
  pinned = { kind: "muscle", m: D.model.muscles[l[round].m - 1], n: l[round].m, t };
  show1(null, pinned, true);
}
/* zoom: the place under the pointer stays where it is */
const reach = (q) => {
  const free = S.mode === "solid",
    m = free ? 0.6 : 0.5 * (1 - 1 / q.zoom);
  q.px = Math.max(-m, Math.min(m, q.px || 0));
  q.py = Math.max(-m, Math.min(m, q.py || 0));
  return q;
};
const zooms = () => (S.mode === "solid" ? [0.6, 16] : [1, 10]);
function closer(q, fx, fy, z) {
  const [lo, hi] = zooms(),
    z0 = q.zoom || 1;
  z = Math.max(lo, Math.min(hi, z));
  q.px = (q.px || 0) + (fx - 0.5) * (1 / z0 - 1 / z);
  q.py = (q.py || 0) + (fy - 0.5) * (1 / z0 - 1 / z);
  q.zoom = z;
  return reach(q);
}
const share = (e) => {
  const [x, y] = spot(e),
    f = field();
  return [(x - f[0]) / f[2], (y - f[1]) / f[3]];
};
/* Brought close, the view turns around the place that is in its middle: among the muscle lines and joints next to the middle the one
   of middle depth. */
function pivot() {
  const v = V(),
    T = lay && lay.tiles[0];
  if (S.mode !== "solid" || (v.zoom || 1) < 1.15 || !T) return null;
  const c = lay.cam,
    l = [],
    see = (p) => {
      const q = c.project(p);
      l.push({ p, d: Math.hypot((q[0] - 0.5) * c.aspect, q[1] - 0.5) * c.h, z: dot(sub(p, c.at), c.dir) });
    };
  for (const w of D.body.courses(T.P)) for (let i = 0; i < w.pt.length; i += 9) see([w.pt[i], w.pt[i + 1], w.pt[i + 2]]);
  for (const n in T.P.B) if (n !== "ground") see(T.P.B[n].p);
  const near = l.reduce((a, b) => Math.min(a, b.d), Infinity),
    at = l.filter((x) => x.d < near + 0.03).sort((a, b) => a.z - b.z),
    /* the leg in front, if both lie behind each other */
    m = at.filter((x) => x.z > at[at.length - 1].z - 0.12);
  if (!m.length) return null;
  const p = m[m.length >> 1].p,
    [x, y] = aim(p);
  return { p, dx: v.px - x, dy: v.py - y };
}
/* how far the picture must be moved so that a place in space comes to its middle */
function aim(p) {
  const w = make({ ...opts(), zoom: 1, px: 0, py: 0 }).whole,
    q = sub(p, w.at);
  return [dot(q, w.V.x) / (w.h * w.aspect), -dot(q, w.V.y) / w.h];
}
/* a view glides to the next one, so that the eye keeps the body */
let gliding = 0;
function glide(to, ms = 480) {
  const v = V(),
    from = { ...v },
    mine = ++gliding,
    d = {};
  for (const k in to) d[k] = to[k] - (from[k] ?? 0);
  if (d.az) d.az = ((((d.az + 180) % 360) + 360) % 360) - 180;
  const c = (d.az || d.el) && to.zoom === undefined && to.px === undefined ? pivot() : null,
    hold = () => {
      if (!c) return;
      const [x, y] = aim(c.p);
      v.px = x + c.dx;
      v.py = y + c.dy;
    };
  loose();
  if (calm.matches || playing || window.kinefigureHold) {
    Object.assign(v, to);
    hold();
    playing || redraw();
    sync();
    return;
  }
  const t0 = performance.now(),
    step = (now) => {
      if (mine !== gliding) return;
      const u = Math.min(1, (now - t0) / ms),
        e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      for (const k in d) v[k] = from[k] + d[k] * e;
      hold();
      if (u < 1) {
        holding = true;
        redraw("fast");
        requestAnimationFrame(step);
      } else {
        Object.assign(v, to);
        hold();
        holding = false;
        redraw();
        sync();
      }
    };
  requestAnimationFrame(step);
}
const whole = () => glide({ zoom: 1, px: 0, py: 0 });
function turn() {
  const near = (v, a, d) => Math.abs(v - a) < d,
    P = new Map();
  let act = null,
    wait = 0,
    ends = 0;
  const on = (e) => {
      if (S.mode !== "figure") return true;
      return !lay.span || spot(e)[1] < lay.span[2] + 2;
    },
    begin = (kind) => {
      const q = [...P.values()],
        v = V(),
        c = [q.reduce((s, p) => s + p.x, 0) / q.length, q.reduce((s, p) => s + p.y, 0) / q.length],
        r = page.getBoundingClientRect(),
        f = field();
      act = {
        kind,
        c,
        v: { ...v },
        d: q.length > 1 ? Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y) : 0,
        w: (f[2] / lay.W) * r.width,
        h: (f[3] / lay.H) * r.height,
        x0: r.left + (f[0] / lay.W) * r.width,
        y0: r.top + (f[1] / lay.H) * r.height,
        around: kind === "turn" ? pivot() : null,
        moved: false,
      };
    },
    done = () => {
      act = null;
      holding = false;
      sheet.classList.remove("turning");
      if (!playing) redraw("fine");
      sync();
    };
  sheet.addEventListener("pointerdown", (e) => {
    if (!D || !lay || (e.pointerType === "mouse" && e.button > 2)) return;
    if (!on(e) && e.pointerType !== "touch") return;
    P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    sheet.setPointerCapture(e.pointerId);
    gliding++;
    const pan = e.button === 1 || e.button === 2 || e.shiftKey;
    if (P.size === 1) begin(on(e) ? (pan && S.mode !== "figure" ? "pan" : "turn") : "none");
    else if (P.size === 2 && S.mode !== "figure") {
      const was = act && act.moved;
      begin("pinch");
      act.moved = true;
      holding = true;
      loose();
      if (was) redraw("fast");
    }
  });
  sheet.addEventListener("pointermove", (e) => {
    const p = P.get(e.pointerId);
    if (!p) {
      if (e.pointerType === "touch" || holding) return;
      cancelAnimationFrame(wait);
      wait = requestAnimationFrame(() => hover(e));
      return;
    }
    p.x = e.clientX;
    p.y = e.clientY;
    if (!act || act.kind === "none") return;
    const q = [...P.values()],
      c = [q.reduce((s, p) => s + p.x, 0) / q.length, q.reduce((s, p) => s + p.y, 0) / q.length],
      dx = c[0] - act.c[0],
      dy = c[1] - act.c[1],
      v = V();
    if (!act.moved) {
      if (Math.hypot(dx, dy) < (e.pointerType === "touch" ? 8 : 4)) return;
      act.moved = true;
      holding = true;
      loose();
      sheet.classList.add("turning");
    }
    if (act.kind === "turn") {
      const free = S.mode === "solid",
        swipe = e.pointerType === "touch" && !free;
      /* a finger that swipes up, as if to scroll the page, must not tip the view under the floor */
      const low = !free ? -25 : e.pointerType === "touch" ? Math.min(-4, act.v.el) : -60;
      let az = act.v.az - dx * 0.42,
        up = swipe ? act.v.el : Math.max(low, Math.min(88, act.v.el + dy * 0.33));
      const n = Math.round(az / 90) * 90;
      if (!free) {
        if (near(az, n, 4) && near(up, 0, 5)) {
          az = n;
          up = 0;
        } else if (near(up, 0, 4)) up = 0;
      }
      v.az = ((az % 360) + 360) % 360;
      v.el = up;
      if (act.around) {
        const [x, y] = aim(act.around.p);
        v.px = x + act.around.dx;
        v.py = y + act.around.dy;
      }
    } else {
      const z =
          act.kind === "pinch" ? act.v.zoom * (Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y) / Math.max(20, act.d)) : act.v.zoom,
        n = { ...act.v };
      closer(n, (act.c[0] - act.x0) / act.w, (act.c[1] - act.y0) / act.h, z);
      n.px -= dx / act.w / n.zoom;
      n.py -= dy / act.h / n.zoom;
      Object.assign(v, reach(n));
    }
    if (!playing) redraw("fast");
  });
  const up = (e) => {
    if (!P.has(e.pointerId)) return;
    P.delete(e.pointerId);
    if (!act) return;
    if (P.size) {
      /* one finger of two was lifted: the other one goes on without a jump */
      begin(S.mode === "solid" ? "turn" : "none");
      act.moved = true;
      return;
    }
    const a = act;
    if (a.moved) return done();
    act = null;
    if (e.type !== "pointerup" || e.button === 2) return;
    choose(e);
  };
  sheet.addEventListener("pointerup", up);
  sheet.addEventListener("pointercancel", up);
  sheet.addEventListener("contextmenu", (e) => S.mode !== "figure" && e.preventDefault());
  sheet.addEventListener("pointerleave", () => {
    cancelAnimationFrame(wait);
    if (pinned) return;
    card.hidden = true;
    unveil();
  });
  /* two fingers belong to the picture, one finger up or down to the page */
  for (const n of ["touchstart", "touchmove"])
    sheet.addEventListener(n, (e) => e.touches.length > 1 && S.mode !== "figure" && e.cancelable && e.preventDefault(), {
      passive: false,
    });
  sheet.addEventListener("gesturestart", (e) => S.mode !== "figure" && e.preventDefault());
  sheet.addEventListener(
    "wheel",
    (e) => {
      if (!D || !lay || S.mode === "figure" || (small.matches && !e.ctrlKey && S.mode !== "solid")) return;
      e.preventDefault();
      gliding++;
      const v = V(),
        s = e.deltaMode === 1 ? 30 : 1;
      if (pinned || !card.hidden) loose();
      closer(v, ...share(e), v.zoom * Math.exp(-e.deltaY * s * (e.ctrlKey ? 0.011 : 0.0016)));
      holding = true;
      if (!playing) redraw("fast");
      clearTimeout(ends);
      ends = setTimeout(() => {
        holding = false;
        if (!playing) redraw("fine");
        sync();
      }, 220);
    },
    { passive: false },
  );
  sheet.addEventListener("dblclick", (e) => {
    if (S.mode === "figure") return;
    const v = V();
    if (v.zoom > 1.05 || v.zoom < 0.95 || Math.abs(v.px) + Math.abs(v.py) > 0.01) whole();
    else {
      const q = closer({ ...v }, ...share(e), 2.6);
      glide({ zoom: q.zoom, px: q.px, py: q.py });
    }
  });
  sheet.addEventListener("keydown", (e) => {
    if (e.target !== sheet || e.ctrlKey || e.metaKey || e.altKey) return;
    const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key],
      v = V();
    if (d) {
      e.preventDefault();
      loose();
      const c = pivot();
      v.az = (v.az + d[0] + 360) % 360;
      v.el = Math.max(S.mode === "solid" ? -60 : -25, Math.min(88, v.el + d[1]));
      if (c) {
        const [x, y] = aim(c.p);
        v.px = x + c.dx;
        v.py = y + c.dy;
      }
      redraw("fast");
      sync();
    } else if ("+=-_0".includes(e.key) && S.mode !== "figure") {
      e.preventDefault();
      if (e.key === "0") return whole();
      const q = closer({ ...v }, 0.5, 0.5, v.zoom * (/[+=]/.test(e.key) ? 1.3 : 1 / 1.3));
      glide({ zoom: q.zoom, px: q.px, py: q.py }, 160);
    } else if (e.key === "Enter") {
      e.preventDefault();
      next1(e.shiftKey ? -1 : 1);
    }
  });
  let keys = false;
  addEventListener("pointerdown", () => (keys = false), true);
  addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Tab" || /^Arrow/.test(e.key)) keys = true;
      /* while the text under the tool fills the screen, the keys belong to the page: Space moves it on, as in any text */
      if (away()) return;
      const step = { ",": -0.01, ".": 0.01, "<": -0.1, ">": 0.1, ";": -0.1, ":": 0.1 }[e.key];
      if (
        step &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !/^(input|textarea|select)$/i.test(e.target.tagName) &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        return shiftTime(step);
      }
      if (e.key !== " " || !moving() || !D || !D.motion || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target,
        free = t === sheet || t === document.body || (!keys && !(/^(input|textarea)$/i.test(t.tagName) && t.type !== "range"));
      if (!free || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      e.stopPropagation();
      if (t !== sheet && t !== document.body) t.blur();
      play(!playing);
    },
    true,
  );
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !card.hidden && !document.querySelector("dialog[open]")) hush();
  });
}

/* ---------- controls ---------- */
let syncs = [];
const sync = () => syncs.forEach((f) => f());
/* A group of settings. A press on its heading folds it; a folded one says in a few words what is set in it.
   Those that are rarely needed start folded, and stay as the person left them while the page is open. */
/* open at first: what the tab is for, and the look. The others say in their heading what is set */
const OPEN = {
    plate: ["Arrangement", "Poses", "Look"],
    figure: ["Curves", "Poses", "Width on paper", "Look"],
    film: ["Curves", "Playback", "Look"],
    solid: ["Playback", "Look", "View"],
  },
  folded = new Map(),
  isShut = (key) => (folded.has(key) ? folded.get(key) : !(OPEN[S.mode] || []).includes(key));
function group(title, ...kids) {
  const o = kids[0] && typeof kids[0].sum === "function" ? kids.shift() : {},
    key = o.key || title,
    body = el("div", { class: "fold" }, ...kids),
    note = el("small"),
    b = el("button", { type: "button" }, el("span", { text: title }), note),
    box = el("section", { class: "group", "data-t": key }, el("h2", {}, b), body),
    set = () => {
      const off = isShut(key);
      b.setAttribute("aria-expanded", !off);
      body.hidden = off;
      box.classList.toggle("shut", off);
      note.textContent = off && o.sum ? o.sum() : "";
    };
  b.onclick = () => {
    folded.set(key, !isShut(key));
    set();
  };
  syncs.push(set);
  return box;
}
/* the order of the groups: what belongs to the open tab comes first */
const ORDER = {
  plate: ["Arrangement", "Poses", "Look", "View", "Muscles", "Forces", "Extras", "Text", "Proportions", "Drawing quality"],
  figure: ["Curves", "Poses", "Width on paper", "Look", "View", "Muscles", "Forces", "Extras", "Text", "Drawing quality"],
  film: ["Curves", "Playback", "Look", "View", "Muscles", "Forces", "Extras", "Text", "Proportions", "Drawing quality"],
  solid: ["Playback", "Look", "View", "Muscles", "Forces", "Extras", "Text", "Drawing quality"],
};
function seg(name, list, get, set) {
  const box = el("div", { class: "seg", role: "radiogroup", "aria-label": name });
  const bs = list.map(([v, t]) =>
    el("button", {
      type: "button",
      role: "radio",
      text: t,
      /* the width of the bold word, so that the row keeps its places when another one is chosen */
      "data-t": t,
      onclick: () => {
        set(v);
        sync();
      },
    }),
  );
  box.append(...bs);
  box.addEventListener("keydown", (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key],
      i = bs.indexOf(document.activeElement);
    if (!d || i < 0) return;
    e.preventDefault();
    const n = bs[(i + d + bs.length) % bs.length];
    n.focus();
    n.click();
  });
  syncs.push(() => {
    const v = get();
    let any = false;
    bs.forEach((b, i) => {
      const on = list[i][0] === v;
      any = any || on;
      b.setAttribute("aria-checked", on);
      b.tabIndex = on ? 0 : -1;
    });
    if (!any) bs[0].tabIndex = 0;
  });
  return box;
}
let ids = 0;
function slide(name, { min, max, step = 1, get, set, show = String, live = "fast", after }) {
  const id = "s" + ++ids,
    o = el("output", { for: id }),
    i = el("input", { type: "range", id, min, max, step });
  i.addEventListener("input", () => {
    set(+i.value);
    o.textContent = show(+i.value);
    bar();
    redraw(live);
  });
  i.addEventListener("change", () => {
    if (after) after();
    sync();
  });
  const bar = () => {
    i.style.setProperty("--at", (i.value - min) / (max - min));
    i.setAttribute("aria-valuetext", o.textContent);
  };
  syncs.push(() => {
    i.value = get();
    o.textContent = show(+get());
    bar();
  });
  return el("div", { class: "slide" }, el("label", { for: id, text: name }), o, i);
}
/* which moments are drawn */
function paced(M, list) {
  const names = { time: "Equal time", move: "Equal movement", event: "Events", own: "By hand" },
    say = {
      time: "The same time from one pose to the next.",
      move: "The joints move equally far from one pose to the next. A pause gets few poses.",
      event:
        "At moments that matter: a foot lands or leaves, the body is lowest or highest, a kicking foot is fastest, the muscles are most active.",
      own: "Drag the marks above the time strip.",
    },
    n = el("p", { class: "note" }),
    box = el(
      "div",
      { class: "paced" },
      el("p", { class: "name", text: "Space them by" }),
      seg(
        "Space them by",
        list.map((k) => [k, names[k]]),
        () => M.pace,
        (v) => {
          if (v === "own" && M.pace !== "own") M.own = ownOf(S.mode === "plate" ? M.n : M.poses);
          M.pace = v;
          playing || redraw();
        },
      ),
      n,
    );
  syncs.push(() => {
    box.hidden = S.mode === "plate" && M.n < 2;
    n.textContent = say[M.pace];
  });
  return box;
}
function tick1(name, get, set, note) {
  const i = el("input", { type: "checkbox" });
  i.addEventListener("change", () => {
    set(i.checked);
    redraw();
    sync();
  });
  i.checked = !!get();
  syncs.push(() => (i.checked = !!get()));
  return el("label", { class: "tick" }, i, el("span", {}, name, note ? el("small", { text: note }) : null));
}
const link = (t, f) => el("button", { type: "button", class: "link", text: t, onclick: f });
const same = (a, b) => Math.abs(a - b) < 1e-3;
const views = () =>
  seg(
    "View",
    [
      [0, "Right"],
      [90, "Front"],
      [180, "Left"],
      [270, "Back"],
    ],
    () => (V().el === 0 ? V().az : null),
    (a) => glide({ az: a, el: 0 }),
  );
/* how far the body travels in the chosen time, and ready arrangements for the plate */
const travel = () => {
  const [a, b] = D.range.map((t) => D.pose(t, true).B[D.root].p);
  return Math.hypot(b[0] - a[0], b[2] - a[2]);
};
const goes = () => travel() > 0.35 * D.tall,
  tidy = (v) => +v.toFixed(2),
  /* so far apart that neighbours touch but do not hide each other */
  beside = (n, f = 0.76) => tidy(Math.max(0, (n - 1) * f * D.wide - (goes() ? travel() : 0)));
/* a movement on the left leg alone is seen from the left, so that the leg that works is the near one */
let turned = false;
const other = (az) => (540 - az) % 360,
  from = (az) => (turned ? other(az) : az);
const SETS = {
  /* as many poses as fill the width of the page beside each other */
  /* own: the number of poses that the person chose, if any */
  side: (own) => {
    const page = S.plate.ratio * D.tall * 1.24,
      n = own || Math.max(3, Math.min(goes() ? 12 : 7, Math.round((page - D.wide) / (0.76 * D.wide)) + 1)),
      f = Math.max(0.66, Math.min(0.95, (page - D.wide) / Math.max(1e-6, (n - 1) * D.wide)));
    if (evenPace() === "time") return { n, spread: beside(n, f), az: from(0), el: 0 };
    /* at chosen moments every pose gets the room it needs: as many poses as fit onto the page, seven at most */
    const a0 = (D.az0 * Math.PI) / 180,
      dir = mulS([Math.cos(a0), 0, -Math.sin(a0)], turned ? -1 : 1),
      need = (n) => {
        const e = elbow(D, moments(D, { pace: "event" }, n), dir),
          all = e.sum[e.sum.length - 1];
        return { n, all, more: e.l + e.r + Math.max(0, e.go) };
      };
    let q = need(own || 7);
    for (let i = 6; !own && i > 3 && q.all + q.more > (small.matches ? 1.02 : 1.3) * page; i--) q = need(i);
    return { n: q.n, spread: tidy(Math.max(0, Math.min(1.02 * q.all, page * 0.97 - q.more))), az: from(0), el: 0 };
  },
  over: (own) => ({ n: own || (goes() ? 12 : 9), spread: 0, az: from(0), el: 0 }),
  row: (own) => ({ n: own || 7, spread: tidy(Math.max(0, 1.7 * Math.max(D.tall, D.wide) - travel())), az: from(38), el: 12 }),
  single: () => ({ n: 1, spread: 0, az: from(0), el: 0 }),
  sticks: () => ({
    n: 55,
    spread: goes() || D.lies ? 0 : tidy(1.6 * D.tall),
    az: from(0),
    el: 0,
    sticks: true,
    trace: false,
  }),
};
/* the number of poses that the person set, for the arrangements with several bodies */
const ownN = (P = S.plate) => (P.mine && P.n > 1 && !P.sticks ? P.n : 0);
/* the arrangement that was in force when the settings were last drawn: the one to space again when a phone is turned */
let arrSeen;
const setNow = () => (arrSeen = setNow1());
const setNow1 = () => {
  const P = S.plate,
    v = S.view.plate;
  /* the arrangement that the person chose stays the chosen one while only the number of poses or the side changes.
     Seen straight from one side, the poses no longer stand at an angle. */
  if (P.arr && SETS[P.arr]) {
    const q = SETS[P.arr](ownN());
    if (!!q.sticks === !!P.sticks && q.n < 2 === P.n < 2 && !(P.arr === "row" && v.el === 0 && v.az % 90 === 0)) return P.arr;
  }
  return Object.keys(SETS).find((k) => {
    const q = SETS[k](ownN());
    return (
      !!q.sticks === !!P.sticks && q.n === P.n && Math.abs(q.spread - P.spread) < 0.04 * D.tall && q.az === v.az && q.el === v.el
    );
  });
};
/* a walk is steady: the same time apart, as in the old photographs. Other movements start, stop and rest: the same movement apart. */
const evenPace = () => (D.now && D.now.kind === "gait" ? "time" : "move");
/* moments chosen by hand are kept as shares of the shown time, so they also fit the next repetition */
const ownOf = (n) => {
  const [a, b] = D.range,
    M = S[S.mode],
    now = M.pace === "own" && M.own ? M.own : lay && lay.times.length > 1 ? lay.times.map((t) => (t - a) / (b - a)) : [0, 1];
  return [...Array(n)].map((_, i) => {
    const x = (i / Math.max(1, n - 1)) * (now.length - 1),
      j = Math.min(now.length - 2, Math.floor(x));
    return now[j] + (now[j + 1] - now[j]) * (x - j);
  });
};
function arrange(k) {
  const P = S.plate,
    odd = (x) => !!x.sticks || x.n < 2;
  /* One pose and Sticks have their own number and spacing. What the person had before comes back after them. */
  if (odd(SETS[k]()) && !odd(P)) P.kept = { n: P.n, pace: P.pace, own: P.own, mine: P.mine };
  else if (!odd(SETS[k]()) && odd(P) && P.kept) {
    Object.assign(P, { n: P.kept.n, pace: P.kept.pace, own: P.kept.own, mine: P.kept.mine, sticks: false });
    P.kept = null;
  }
  const q = SETS[k](ownN());
  if (P.pace === "own") {
    if (odd(q)) P.pace = evenPace();
    else if (!P.own || P.own.length !== q.n) P.own = ownOf(q.n);
  }
  if (q.sticks && P.pace === "event") P.pace = evenPace();
  Object.assign(S.plate, { n: q.n, spread: q.spread, sticks: !!q.sticks, trace: !!q.trace, arr: k, ownGap: false });
  Object.assign(S.view.plate, view0(q.az, q.el));
  build();
  redraw();
}
/* what each tab makes, and where that is used */
const LINES = {
  plate: ["Poses in one picture, no graphs.", "For a poster or slide."],
  figure: ["Curves, with the poses above them.", "For a paper."],
  film: ["The body moves as the curves are drawn.", "For a talk."],
  solid: [finger.matches ? "Turn the body and tap any muscle." : "Turn the body and click any muscle.", "To explore results."],
};
/* the line for one tab: for the open one, or for the one under the pointer */
function pitch(m = S.mode) {
  const p = $("#say");
  if (!p) return;
  /* without a motion every tab shows the same standing model */
  const l =
    D && !D.motion && m === S.mode
      ? ["The model stands in its default pose.", "Add a motion (.mot or .sto) under Open files."]
      : LINES[m];
  p.replaceChildren(el("span", { text: l[0] }), " ", el("span", { text: l[1] }));
}
/* the drawings on the tabs, again for every recording and every part of it */
let signKey = "";
function sign() {
  if (READER || !D) return;
  const s = D.signals().find((q) => S.figure.sigs.includes(q.id) && q.kind !== "score" && q.sides),
    k = [D.uid, ...D.range, s && s.id].join();
  if (k === signKey) return;
  signKey = k;
  const G = signs(D, s);
  document.querySelectorAll("[role=tab]").forEach((b) => (b.querySelector("i").innerHTML = G[b.dataset.m]));
}
/* one step back and forth: every settled change is remembered, with the moment that was shown */
let past = [],
  next = [],
  here = "",
  settling = 0;
const now1 = () => JSON.stringify({ S, time: moving() ? +time.toFixed(4) : 0 });
/* the moment that was shown last in every view: a step back returns to it, also if only the time was moved in between */
const clock = {};
const dated = (a) => {
  const q = JSON.parse(a);
  if (clock[q.S.mode] !== undefined) q.time = clock[q.S.mode];
  return JSON.stringify(q);
};
const same1 = (a, b) => a && b && JSON.stringify(JSON.parse(a).S) === JSON.stringify(JSON.parse(b).S);
const modeOf = (a) => JSON.parse(a).S.mode;
const steps = () => {
  $("#undo").disabled = !past.length;
  $("#redo").disabled = !next.length;
};
function remember() {
  clearTimeout(settling);
  settling = setTimeout(() => {
    if (!D || holding || READER) return;
    const s = now1();
    if (same1(s, here)) return;
    /* going to another tab is not a step to take back, nor is what the page sets by itself on the way */
    if (here && modeOf(s) !== modeOf(here)) {
      here = s;
      return;
    }
    if (here) past.push(dated(here));
    if (past.length > 80) past.shift();
    next = [];
    here = s;
    steps();
  }, 260);
}
function travelTo(from, into) {
  clearTimeout(settling);
  const s = now1();
  if (here && !same1(s, here) && from === past) past.push(dated(here));
  const was = from.pop();
  if (!was) return;
  into.push(same1(s, here) || from !== past ? dated(here) : s);
  here = was;
  steps();
  const q = JSON.parse(was);
  restore({ S: q.S }, q.time);
}
const undo = () => travelTo(past, next),
  redo = () => travelTo(next, past);
/* a note over the picture while only chosen muscles are shown */
function onlySome() {
  const l = S.only.map(muscleName);
  $("#only").hidden = !l.length || S.by === "off";
  $("#only span").textContent = l.length === 1 ? "Only " + lower(l[0]) : `Only ${l.length} muscles`;
}
const lower = (s) => s[0].toLowerCase() + s.slice(1);
function build() {
  if (READER) return manual();
  syncs = [remember, onlySome];
  ids = 0;
  const p = $("#panel"),
    m = S.mode,
    M = S[m],
    mus = D.model.muscles.length > 0,
    again = () => {
      playing || redraw();
    };
  const looks = el(
      "div",
      { class: "looks", role: "radiogroup", "aria-label": "Look" },
      ...[
        ["black", "Navy"],
        ["white", "White"],
        ["line", "Line"],
      ].map(([v, t]) => {
        const b = el(
          "button",
          {
            type: "button",
            role: "radio",
            onclick: () => {
              setLook(v);
              again();
              build();
            },
          },
          el("canvas", { width: 120, height: 150, "data-v": v, style: `background:${LOOKS[v].bg}` }),
          el("span", { text: t }),
        );
        syncs.push(() => b.setAttribute("aria-checked", S.looks[S.mode] === v));
        return b;
      }),
    ),
    tints =
      S.looks[m] === "line" || S.by === "off"
        ? null
        : el(
            "div",
            { class: "tints", role: "radiogroup", "aria-label": "Colour scale" },
            ...Object.keys(TINTS).map((v) => {
              const c = look(S.looks[m], v),
                b = el(
                  "button",
                  {
                    type: "button",
                    role: "radio",
                    onclick: () => {
                      S.tint = v;
                      again();
                      sync();
                    },
                  },
                  el("i", {
                    style: `background:linear-gradient(90deg,${[...Array(9)].map((_, i) => c.sc.css(i / 8)).join()} 84%,${c.force} 84%)`,
                  }),
                  el("span", { text: TINTS[v].name }),
                );
              syncs.push(() => b.setAttribute("aria-checked", S.tint === v));
              return b;
            }),
          );
  const G = [];
  G.push(
    group(
      "Look",
      { sum: () => ({ black: "Navy", white: "White", line: "Line" })[S.looks[S.mode]] || "" },
      looks,
      tints,
      /* a look that changes with the tab would seem to change by itself */
      el("p", {
        class: "note",
        text: m === "figure" ? "Each tab keeps its own look. Curves starts white, as on paper." : "Each tab keeps its own look.",
      }),
    ),
  );
  G.push(
    group(
      "Drawing quality",
      { sum: () => ({ quick: "Quick", fine: "Fine", finest: "Finest" })[S.detail] },
      seg(
        "Drawing quality",
        [
          ["quick", "Quick"],
          ["fine", "Fine"],
          ["finest", "Finest"],
        ],
        () => S.detail,
        (v) => {
          S.detail = v;
          soft = v === "quick" ? 0.6 : 1;
          rounder();
          idled = "";
          again();
        },
      ),
      el("p", {
        class: "note",
        text: "Light, fibres and smoothness. The data stay the same. Quick is for older computers.",
      }),
      el(
        "p",
        { class: "line" },
        el("span", { text: "Even finer:" }),
        link("Take it to Blender", () => saving("blender")),
      ),
    ),
  );
  if (m === "plate" && D.motion)
    G.push(
      group(
        "Arrangement",
        seg(
          "Arrangement",
          [
            ["side", "Side by side"],
            ["over", "Overlaid"],
            ["row", "At an angle"],
            ["single", "One pose"],
            ["sticks", "Sticks"],
          ],
          setNow,
          arrange,
        ),
        M.n === 1 ? el("p", { class: "note", text: "Press on the time strip to choose the moment." }) : null,
      ),
    );
  if (m === "plate" && D.motion && M.n > 1)
    G.push(
      group(
        "Poses",
        slide(M.sticks ? "About how many" : "How many", {
          min: 1,
          max: M.sticks ? 90 : 24,
          get: () => M.n,
          set: (v) => {
            /* the arrangement in force keeps its spacing for the new number of poses */
            const k = setNow();
            if (M.pace === "own" && v > 1) M.own = ownOf(v);
            M.n = v;
            M.mine = true;
            if (v > 1 && (k === "side" || k === "over" || k === "row")) {
              M.arr = k;
              /* a spacing set by hand stays */
              if (!M.ownGap) M.spread = SETS[k](v).spread;
            }
          },
          after: () => M.n < 2 && build(),
        }),
        /* sticks stand at even steps in time */
        M.sticks ? null : paced(M, ["event", "time", "move", "own"]),
        slide("Pull apart", {
          min: 0,
          max: tidy(Math.max(2.4 * Math.max(D.tall, D.wide), beside(24))),
          step: 0.01,
          get: () => M.spread,
          set: (v) => {
            M.spread = v;
            /* the spacing is the person's own now. The arrangement stays what it looks like: no spacing is overlaid */
            M.ownGap = v > 0;
            if (!M.sticks) M.arr = v < 0.04 * D.tall ? "over" : M.arr === "row" ? "row" : "side";
          },
          show: (v) =>
            v
              ? (D.tall < 1 ? Math.round(v * 100) + " cm" : v.toFixed(1) + " m") + (M.ownGap ? ", own spacing" : "")
              : "as recorded",
        }),
      ),
    );
  if (m === "figure" && D.motion) {
    const c = curves();
    c.lastChild.append(
      el("p", { class: "name", text: "Along the time axis" }),
      seg(
        "Along the time axis",
        [
          ["percent", called(D.now).short],
          ["time", "Time (s)"],
        ],
        () => M.axis,
        (v) => {
          M.axis = v;
          again();
        },
      ),
    );
    G.push(
      c,
      group(
        "Poses",
        slide("How many", {
          min: 3,
          max: 15,
          get: () => M.poses,
          set: (v) => {
            if (M.pace === "own") M.own = ownOf(v);
            M.poses = v;
          },
          /* at chosen moments there can be fewer */
          show: (v) => (M.pace === "event" ? "up to " + v : String(v)),
        }),
        paced(M, ["event", "time", "own"]),
      ),
    );
  }
  if (moving() && D.motion)
    G.push(
      m === "film" ? curves() : null,
      group(
        "Playback",
        { sum: () => (M.slow === 1 ? "real speed" : "1/" + M.slow + " of real speed") },
        slide("Speed", {
          min: 0,
          max: 4,
          step: 1,
          get: () => [16, 8, 4, 2, 1].indexOf(M.slow),
          set: (v) => (M.slow = [16, 8, 4, 2, 1][v]),
          show: (v) => ["1/16", "1/8", "1/4", "1/2", "real"][v] + (v < 4 ? " of real speed" : " speed"),
        }),
        m === "film"
          ? slide("Camera sways", {
              min: 0,
              max: 45,
              step: 1,
              get: () => M.sway,
              set: (v) => (M.sway = v),
              show: (v) => (v ? v + "\u00b0" : "off"),
            })
          : null,
        D.way > 0.3
          ? tick1(
              "Camera follows the body",
              () => M.walk,
              (v) => (M.walk = v),
            )
          : null,
      ),
    );
  G.push(
    group(
      "View",
      {
        sum: () => (V().el === 0 && { 0: "Right", 90: "Front", 180: "Left", 270: "Back" }[Math.round(V().az)]) || "at an angle",
      },
      views(),
      m === "figure"
        ? null
        : slide("Closer", {
            min: 0,
            max: 1,
            step: 0.01,
            get: () => Math.log(V().zoom) / Math.log(zooms()[1]),
            set: (v) => {
              const q = V(),
                z = Math.exp(v * Math.log(zooms()[1]));
              q.zoom = z;
              reach(q);
            },
            show: () => (Math.abs(V().zoom - 1) < 0.01 ? "whole" : V().zoom.toFixed(1) + "\u00d7"),
          }),
      m === "solid"
        ? link("Hips to feet", () => {
            const w = make({ ...opts(), zoom: 1, px: 0, py: 0 }).whole,
              { zoom, px, py } = legsOf(w, D.pose(time), 0.93, time, opts().head, below());
            glide({ zoom, px, py });
          })
        : null,
      m === "figure" ? null : link("Show the whole picture", whole),
    ),
  );
  if (mus && !M.sticks) {
    const by = [];
    if (D.motion && D.act) by.push(["activation", "Activation"]);
    if (D.motion && D.mforce) by.push(["force", "Force"]);
    by.push(["one", "One colour"], ["off", "Off"]);
    const more = el(
      "p",
      { class: "line" },
      el("span"),
      link("Choose", () => muscleList()),
    );
    syncs.push(
      () =>
        (more.firstChild.textContent = S.only.length
          ? S.only.length + " chosen, the others hidden"
          : "All " + D.model.muscles.length + " shown"),
    );
    G.push(
      group(
        "Muscles",
        { sum: () => (by.find((b) => b[0] === S.by) || [0, ""])[1] },
        seg(
          "Colour the muscles by",
          by,
          () => S.by,
          (v) => {
            S.by = v;
            again();
            build();
          },
        ),
        D.body.flesh && S.by !== "off"
          ? seg(
              "Shape of the muscles",
              [
                [false, "Anatomical"],
                [true, "Simple"],
              ],
              () => S.plain,
              (v) => {
                S.plain = v;
                again();
                build();
              },
            )
          : null,
        D.body.flesh && S.by !== "off"
          ? el("p", {
              class: "note",
              text: S.plain
                ? "A spindle along the path in the model, with a volume worked out from its largest force and fibre length."
                : "Shapes of leg muscles from an anatomical atlas, fitted to this model. They were not measured in the participant.",
            })
          : null,
        S.plain || !D.body.flesh
          ? slide("Thickness", {
              min: 0,
              max: 1,
              step: 0.05,
              get: () => S.size,
              set: (v) => (S.size = v),
              show: (v) => (v === 0 ? "lines" : v === 1 ? "as in the model" : Math.round(v * 100) + " %"),
            })
          : null,
        more,
      ),
    );
  }
  if (D.force)
    G.push(
      group(
        D.force.list.every((f) => f.foot) ? "Ground reaction force" : "Forces",
        { key: "Forces", sum: () => (S.lines ? "shown" : "hidden") },
        tick1(
          D.force.list.every((f) => f.foot) ? "Show the ground reaction force" : "Show the forces",
          () => S.lines,
          (v) => (S.lines = v),
        ),
        slide("Arrow length", {
          min: 0.3,
          max: 1.6,
          step: 0.05,
          get: () => S.fl,
          set: (v) => (S.fl = v),
          show: (v) => Math.round((v / 0.95) * 100) + " %",
        }),
      ),
    );
  const upper = upperBodies().length > 0,
    det = [];
  if (upper)
    det.push(
      seg(
        "Body",
        [
          ["whole", "Whole body"],
          ["legs", "Legs only"],
        ],
        () => S.part,
        (v) => {
          S.part = v;
          hide();
          again();
        },
      ),
    );
  if (D.model.muscles.some((q) => sideOf(q.n)) || (D.force && D.force.list.some((f) => f.side)))
    det.push(
      el("p", { class: "name", text: hasLegs() ? "Highlighted leg" : "Highlighted side" }),
      seg(
        hasLegs() ? "Highlighted leg" : "Highlighted side",
        [
          ["auto", "Automatic"],
          ["r", "Right"],
          ["l", "Left"],
        ],
        () => S.side,
        (v) => {
          S.side = v;
          again();
        },
      ),
    );
  if (m === "solid" || (m === "plate" && M.n === 1))
    det.push(
      tick1(
        S.by === "force" ? "Names of the muscles with the highest forces" : "Names of the most active muscles",
        () => S.names,
        (v) => (S.names = v),
      ),
    );
  if (m !== "figure" && D.motion && (M.n === undefined || M.n > 1))
    det.push(
      tick1(
        "Traces of the joints",
        () => M.trace,
        (v) => (M.trace = v),
        m === "plate" ? "One dot every 20 ms." : "The way of the last half second.",
      ),
    );
  if (S.looks[m] === "black" && mus && S.by !== "off")
    det.push(
      tick1(
        S.by === "force" ? "Glow around muscles with high forces" : "Glow around active muscles",
        () => S.glow,
        (v) => (S.glow = v),
        "For the eye only. It lies behind the body and changes no colour on it.",
      ),
    );
  if (m !== "figure")
    det.push(
      tick1(
        m === "plate" ? "Ruler and times" : "Floor",
        () => M.ruler,
        (v) => (M.ruler = v),
      ),
    );
  if (m === "figure" && lands(D))
    det.push(
      tick1(
        "Foot contact",
        () => S.contact,
        (v) => (S.contact = v),
      ),
    );
  if (D.markers)
    det.push(
      tick1(
        "Markers",
        () => S.marks,
        (v) => (S.marks = v),
      ),
    );
  det.push(
    tick1(
      "Scales",
      () => S.legend,
      (v) => (S.legend = v),
    ),
  );
  if (D.still.size)
    det.push(
      tick1(
        "Parts without recorded movement",
        () => S.still,
        (v) => {
          S.still = v;
          hide();
        },
        "They stay in the model's default pose.",
      ),
    );
  G.push(
    group(
      "Extras",
      {
        sum: () =>
          [
            S.part === "legs" ? "legs only" : "",
            S.side !== "auto" ? (S.side === "r" ? "right" : "left") + " highlighted" : "",
            D.markers && S.marks ? "markers" : "",
            S.legend ? "" : "no scales",
          ]
            .filter(Boolean)
            .join(", "),
      },
      ...det,
    ),
  );
  const letters = [
    seg(
      "Typeface",
      [
        ["archivo", "Archivo"],
        ["arial", "Like Arial"],
      ],
      () => S.face,
      (v) => {
        S.face = v;
        again();
      },
    ),
  ];
  if (m !== "figure")
    letters.push(
      slide("Size of the letters", {
        min: 0.8,
        max: 2.2,
        step: 0.1,
        get: () => M.text,
        set: (v) => (M.text = v),
        show: (v) => Math.round(v * 100) + " %",
      }),
    );
  G.push(
    group(
      "Text",
      {
        sum: () =>
          (S.face === "arial" ? "Like Arial" : "Archivo") + (m === "figure" ? "" : ", " + Math.round(M.text * 100) + " %"),
      },
      ...letters,
    ),
  );
  if (m === "figure")
    G.push(
      group(
        "Width on paper",
        seg(
          "Width on paper",
          [
            [90, "90 mm"],
            [140, "140 mm"],
            [190, "190 mm"],
          ],
          () => M.width,
          (v) => {
            M.width = v;
            if (v === 90 && M.poses > 6) M.poses = 5;
            if (v === 190 && M.poses < 6) M.poses = 7;
            again();
          },
        ),
        el("p", { class: "note", text: "One column, one and a half, or two columns in many journals." }),
      ),
    );
  else if (m !== "solid")
    G.push(
      group(
        "Proportions",
        { sum: () => ({ 2: "2:1", 1.78: "16:9", 1.33: "4:3", 1: "1:1", 0.8: "4:5", 0.56: "9:16" })[+M.ratio.toFixed(2)] || "" },
        seg(
          "Proportions",
          m === "plate"
            ? [
                [2, "2:1"],
                [16 / 9, "16:9"],
                [4 / 3, "4:3"],
                [1, "1:1"],
                [4 / 5, "4:5"],
              ]
            : [
                [16 / 9, "16:9"],
                [1, "1:1"],
                [4 / 5, "4:5"],
                [9 / 16, "9:16"],
              ],
          () => [2, 16 / 9, 4 / 3, 1, 4 / 5, 9 / 16].find((x) => same(x, M.ratio)),
          (v) => {
            M.ratio = v;
            /* chosen by hand: it stays when the phone is turned */
            M.ratioMine = true;
            again();
          },
        ),
      ),
    );
  G.push(
    el(
      "section",
      { class: "group end" },
      link("Back to the start settings", () => {
        const keep = S.mode,
          r = S.range;
        S = fresh();
        turned = false;
        S.mode = keep;
        S.range = r;
        firstCurves();
        hide();
        begin();
        dress();
        build();
        playing || redraw();
      }),
      link("About and limits", () => openBox($("#dAbout"))),
    ),
  );
  manual();
  const rank = (g) => {
    const i = ORDER[m].indexOf(g.dataset.t);
    return g.classList.contains("end") ? 99 : i < 0 ? 50 : i;
  };
  p.replaceChildren(...G.filter(Boolean).sort((a, b) => rank(a) - rank(b)));
  pitch();
  sign();
  sync();
  samplesShow();
}
/* the finest level also makes the surfaces of the muscles rounder */
let roundNow = false;
function rounder() {
  const r = !!level().round;
  if (!D || !lib || !lib.atlas || r === roundNow) return;
  roundNow = r;
  D.body.dressUp(lib.atlas, r);
  press.forget();
  if (press.st.sets) press.st.sets.clear();
}
/* how to handle the picture, in one line under it; on a moment that matters, the name of that moment */
let evNow = "";
function manual() {
  if ($("#large")) $("#large").hidden = READER || S.mode !== "figure" || small.matches;
  const t = finger.matches,
    m = S.mode,
    here = evNow && moving();
  $("#hint").classList.toggle("ev", !!here);
  ($("#hint span") || $("#hint")).textContent = here
    ? evNow
    : m === "figure"
      ? t
        ? "Tap a curve or a muscle."
        : wideNow
          ? "Point at a curve or at a muscle. Scroll for the rest."
          : "Point at a curve or at a muscle."
      : m === "solid"
        ? t
          ? "Swipe to turn, pinch to come closer. Tap a muscle."
          : "Drag to turn, scroll to come closer, Shift and drag to move. Click a muscle."
        : t
          ? "Swipe to turn, pinch to come closer. Tap a muscle."
          : "Drag to turn, scroll to come closer, Shift and drag to move. Point at a muscle.";
}
function setLook(v) {
  S.looks[S.mode] = v;
  dress();
}
function setMode(m, t) {
  if (m === S.mode) return;
  const was = S.mode;
  S.mode = m;
  root.dataset.mode = m;
  gliding++;
  dress();
  document.querySelectorAll("[role=tab]").forEach((b) => {
    const on = b.dataset.m === m;
    b.setAttribute("aria-selected", on);
    b.tabIndex = on ? 0 : -1;
  });
  hush();
  if ($("#toast")) $("#toast").hidden = true;
  show1st(m);
  build();
  if (t !== undefined) {
    playing = false;
    $("#play").classList.remove("on");
    if (moving() && t) time = Math.max(D.range[0], Math.min(D.range[1], t));
    redraw();
  } else if (m === "film") {
    if (was !== "solid") time = D.range[0];
    play(!calm.matches && !!D.motion);
  } else {
    playing = false;
    $("#play").classList.remove("on");
    if (m === "solid" && was !== "film") time = lively();
    if (m === "solid") frame();
    redraw();
  }
}
/* the 3D view begins with the whole movement in the picture */
function frame() {
  Object.assign(S.view.solid, { zoom: 1, px: 0, py: 0 });
}
/* the moment with the most muscle work in the shown part: a good first pose for one body */
function lively() {
  const [a, b] = D.range,
    A = D.act || D.mforce;
  if (!(b > a)) return a;
  if (!A) return (a + b) / 2;
  let best = -1,
    t0 = (a + b) / 2;
  for (let i = 4; i <= 76; i++) {
    const t = a + ((b - a) * i) / 80;
    let s = 0;
    for (const m of D.model.muscles) {
      const c = A.map[m.n];
      if (c) s += ((valueAt(A.T, c, t) || 0) / (A.max || 1)) ** 2 * Math.cbrt(m.F * m.lo);
    }
    if (s > best) {
      best = s;
      t0 = t;
    }
  }
  return t0;
}
/* parts of the body */
function upperBodies() {
  const M = D.model,
    kids = (b) => M.joints.filter((J) => J.a.body === b).map((J) => J.b.body),
    all = (b) => [b, ...kids(b).flatMap(all)],
    t = kids(D.root).find((b) => all(b).some((x) => /torso|thorax|trunk|spine|lumbar|abdomen|head/i.test(x)));
  return t ? all(t) : [];
}
function hide() {
  const o = D.body.off;
  o.clear();
  if (!S.still) D.still.forEach((b) => o.add(b));
  if (S.part === "legs") upperBodies().forEach((b) => o.add(b));
  D.cache.clear();
  D.measure();
  reelKey = "";
}
/* small pictures of the three looks, made from the person's own data */
let samplePics = {};
async function samples() {
  const id = D.uid,
    o = {
      ...opts(),
      n: 1,
      spread: 0,
      ratio: 0.8,
      ruler: false,
      legend: false,
      lines: false,
      names: false,
      sticks: false,
      at: lively(),
      az: from(0),
      el: 0,
      zoom: 1,
      px: 0,
      py: 0,
      persp: 0,
      bump: 0.5,
    };
  for (const v of ["black", "white", "line"]) {
    if (press.busy || dirty || playing || holding) break;
    /* the hips and thighs, close enough to see what a look does to them */
    const K = look(v, S.tint),
      q = { ...K, hull: K.hull * (v === "line" ? 2 : 1.4) },
      w = plate(D, o, q).whole,
      m = sub(D.centre(D.pose(o.at)), w.at),
      z = { ...o, zoom: 1.9, px: dot(m, w.V.x) / (w.h * w.aspect), py: 0.05 - dot(m, w.V.y) / w.h },
      l = plate(D, z, q),
      pics = await press.finish(D, z, q, l, 160 / l.W, 24);
    if (!pics || D.uid !== id) return;
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 200;
    compose(new Screen(c.getContext("2d"), 160 / l.W), l, pics);
    samplePics[v] = c;
    samplesShow();
  }
}
function samplesShow() {
  document.querySelectorAll(".looks canvas").forEach((c) => {
    const s = samplePics[c.dataset.v];
    if (!s) return;
    c.width = s.width;
    c.height = s.height;
    c.getContext("2d").drawImage(s, 0, 0);
  });
}

/* ---------- curves and muscles: lists to choose from ---------- */
/* curves for a start. A walk gets the ground force and two muscles of the leg; any other movement gets the force,
   the joint that moves most and the muscle that works most in the part that is shown. */
const FREE =
  /^angle:(pro_sup|wrist|arm_rot|arm_add|mtp|subtalar|pelvis|hip_rotation|hip_adduction|lumbar_bending|lumbar_rotation)/;
/* large muscles that most readers know; a small one can work hard and still say little about the movement */
const LARGE =
  /^(soleus|gasmed|med_gas|gastroc|vaslat|vas_lat|vasti|recfem|rect_fem|bflh|bifemlh|semimem|hamstrings|gl(ut_)?max\d?|gl(ut_)?med\d?|tibant|tib_ant|psoas|iliopsoas|DELT\d|delt|BIC(long|short)|TRI(long|lat|med)|BRA|PECM|LAT|trap|rect_abd|ercspn)/i;
function firstCurves() {
  const has = (i) => sig.has(i),
    good = ["soleus", "semimem", "gasmed", "vaslat", "tibant", "recfem", "bflh"],
    emg = D.emg ? good.filter((b) => D.emg.map[b]) : [],
    any = [...sig.keys()].slice(0, 2);
  let l;
  if (!D.now || D.now.kind !== "gait") l = busy();
  else {
    const want = ["force:y", ...(emg.length > 1 ? emg : ["soleus", "semimem"]).map((b) => "activation:" + b)]
        .filter(has)
        .slice(0, 3),
      rest = ["force:y", "angle:knee_angle", "angle:hip_flexion", "angle:ankle_angle"].filter(has);
    l = want.length >= 2 ? want : rest.slice(0, 3);
  }
  if (!l.length) l = any;
  /* with activations for many muscles, all of one leg are shown at once instead of a single one */
  const many = sig.has("score") && D.model.muscles.length > 20;
  S.figure.sigs = many ? [...l.filter((x) => /^force/.test(x)).slice(0, 1), "score"] : l.slice();
  S.film.sigs = [l[0], l[l.length > 1 ? l.length - 1 : 0]].filter((v, i, a) => v && a.indexOf(v) === i);
  chosen = false;
}
function busy() {
  const [a, b] = D.range,
    K = 40,
    look = (s) => {
      let move = 0,
        work = 0;
      for (const sd in s.sides) {
        let lo = Infinity,
          hi = -Infinity,
          sum = 0,
          n = 0;
        for (let i = 0; i <= K; i++) {
          const v = D.val(s, sd, a + ((b - a) * i) / K);
          if (!isFinite(v)) continue;
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
          sum += v;
          n++;
        }
        if (n) {
          move = Math.max(move, hi - lo);
          work = Math.max(work, sum / n);
        }
      }
      return { id: s.id, move, work };
    },
    of = (k) => [...sig.values()].filter((s) => s.kind === k).map(look),
    turn = of("angle").filter((x) => sig.get(x.id).u === "°"),
    main = turn.filter((x) => !FREE.test(x.id)),
    joints = (main.length ? main : turn).filter((x) => x.move > 1).sort((x, y) => y.move - x.move),
    /* on the ground the legs come first, unless another joint moves much more, as in a throw */
    leg = D.force && D.force.list.some((f) => f.foot) && joints.find((x) => /hip|knee|ankle/i.test(x.id)),
    muscles = of(D.act ? "activation" : "mforce"),
    known = muscles.filter((x) => LARGE.test(sig.get(x.id).b)),
    work = (known.length ? known : muscles).filter((x) => x.work > 0).sort((x, y) => y.work - x.work),
    force = sig.has("force:y") ? ["force:y"] : [...sig.keys()].filter((i) => /^force\..*:y$/.test(i)).slice(0, 1);
  return [
    ...force,
    ...(leg && leg.move > 0.4 * joints[0].move ? [leg, ...joints.filter((x) => x !== leg)] : joints)
      .slice(0, work.length ? 1 : 2)
      .map((x) => x.id),
    ...work.slice(0, force.length ? 1 : 2).map((x) => x.id),
  ].slice(0, 3);
}
/* another part may be another movement: fresh curves, unless the person chose them */
let chosen = false;
function curvesFor() {
  if (chosen || !D.motion) return;
  const was = S.figure.sigs.join();
  firstCurves();
  if (S.figure.sigs.join() !== was) build();
  redraw();
}
function curves() {
  const M = S[S.mode],
    ul = el("ul", { class: "curves" }),
    box = group(
      "Curves",
      ul,
      el(
        "p",
        { class: "line" },
        link("Add or change", () => curveList()),
      ),
    );
  syncs.push(() =>
    ul.replaceChildren(
      ...M.sigs
        .map((id, i) => {
          const s = sig.get(id);
          if (!s) return null;
          return el(
            "li",
            {},
            el("span", { text: s.t }),
            i
              ? el("button", {
                  type: "button",
                  class: "up",
                  "aria-label": "Move " + s.t + " up",
                  onclick: () => {
                    M.sigs.splice(i - 1, 0, M.sigs.splice(i, 1)[0]);
                    chosen = true;
                    playing || redraw();
                    sync();
                  },
                })
              : null,
            el("button", {
              type: "button",
              class: "x",
              "aria-label": "Remove " + s.t,
              onclick: () => {
                M.sigs.splice(i, 1);
                chosen = true;
                playing || redraw();
                sync();
              },
            }),
          );
        })
        .filter(Boolean),
    ),
  );
  if (S.mode === "film" && D.model.muscles.length && (D.act || D.mforce))
    box.append(
      tick1(
        "Outline these muscles on the body",
        () => S.film.mark !== false,
        (v) => (S.film.mark = v),
      ),
    );
  if (D.emg) {
    box.append(
      tick1(
        "Measured EMG as a dashed line",
        () => S.emg,
        (v) => (S.emg = v),
        "Scaled to its highest value in the file.",
      ),
    );
    if (!D.emg.side)
      box.append(
        el(
          "p",
          { class: "line" },
          el("span", { text: "EMG is from the" }),
          seg(
            "EMG side",
            [
              ["r", "right leg"],
              ["l", "left leg"],
            ],
            () => D.emgSide,
            (v) => {
              D.emgSide = v;
              playing || redraw();
            },
          ),
        ),
      );
  }
  return box;
}
const KINDS = {
  score: "Muscles",
  force: "Forces",
  angle: "Joint angles",
  moment: "Joint moments",
  activation: "Muscle activation",
  mforce: "Muscle force",
  x: "Other files",
};
function mini(s) {
  const c = el("canvas", { width: 160, height: 36 }),
    g = c.getContext("2d"),
    [a, b] = D.range,
    Y = [];
  let lo = Infinity,
    hi = -Infinity;
  for (const d in s.sides) {
    const y = [];
    for (let i = 0; i <= 60; i++) {
      const v = D.val(s, d, a + ((b - a) * i) / 60);
      y.push(v);
      if (isFinite(v)) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
    Y.push([d, y]);
  }
  if (s.kind === "activation") {
    lo = 0;
    hi = 1;
  }
  if (!(hi > lo)) {
    hi = lo + 1;
  }
  const css = getComputedStyle(root);
  Y.sort((p, q) => (p[0] === "r" ? 1 : -1));
  for (const [d, y] of Y) {
    g.strokeStyle = css.getPropertyValue(d === "l" ? "--soft" : "--ink").trim();
    g.lineWidth = 2;
    g.beginPath();
    let on = false;
    y.forEach((v, i) => {
      if (!isFinite(v)) {
        on = false;
        return;
      }
      const x = 3 + (154 * i) / 60,
        z = 32 - (28 * (v - lo)) / (hi - lo);
      on ? g.lineTo(x, z) : g.moveTo(x, z);
      on = true;
    });
    g.stroke();
  }
  return c;
}
function chooser(id, title, rows, isOn, toggle, extra) {
  const d = $(id),
    q = el("input", { type: "search", placeholder: "Search", "aria-label": "Search", id: id.slice(1) + "q" }),
    list = el("div", { class: "list" });
  let lastKind = null;
  const items = rows.map((r) => {
    const h = r.kind !== lastKind && r.kind ? el("h3", { text: r.kind }) : null;
    lastKind = r.kind;
    const b = el(
      "button",
      { type: "button", class: "row", "aria-pressed": String(!!isOn(r)) },
      el("span", { text: r.t }),
      r.pic ? r.pic() : null,
    );
    b.addEventListener("click", () => {
      toggle(r);
      items.forEach((i) => i.b.setAttribute("aria-pressed", isOn(i.r)));
    });
    if (h) list.append(h);
    list.append(b);
    return { r, b, h };
  });
  const none = el("p", { class: "note", text: "Nothing found. Try a part of the name, such as knee or force.", hidden: true });
  q.addEventListener("input", () => {
    const w = q.value.trim().toLowerCase().split(/\s+/);
    let shown = new Set();
    items.forEach((i) => {
      /* also by the words that OpenSim and the field use for the same thing */
      const ok = w.every((x) => (i.r.t + " " + i.r.kind + " " + i.r.id + " " + (i.r.also || "")).toLowerCase().includes(x));
      i.b.hidden = !ok;
      if (ok) shown.add(i.r.kind);
    });
    items.forEach((i) => {
      if (i.h) i.h.hidden = !shown.has(i.r.kind);
    });
    none.hidden = items.some((i) => !i.b.hidden);
  });
  list.append(none);
  d.replaceChildren(top(d, title), el("div", { class: "tools" }, q, ...(extra || [])), list);
  openBox(d);
}
const top = (d, t) =>
  el(
    "div",
    { class: "dtop" },
    el("h2", { text: t, tabindex: -1 }),
    el("button", { type: "button", class: "x", "aria-label": "Close", onclick: () => d.close() }),
  );
function curveList() {
  const M = S[S.mode];
  chooser(
    "#dList",
    "Curves",
    [...sig.values()].map((s) => ({
      id: s.id,
      /* under a heading that says what the numbers are, the name is enough */
      t: s.group ? s.name : s.t + (s.u ? " (" + s.u + ")" : ""),
      kind: s.group || KINDS[s.kind],
      also: {
        angle: "kinematics coordinate inverse kinematics ik",
        moment: "torque kinetics inverse dynamics id net joint moment",
        force: "grf ground reaction force plate",
        activation: "muscle activity",
        mforce: "muscle force tendon",
      }[s.kind],
      pic: s.kind === "score" ? null : () => mini(s),
    })),
    (r) => M.sigs.includes(r.id),
    (r) => {
      const i = M.sigs.indexOf(r.id);
      i < 0 ? M.sigs.push(r.id) : M.sigs.splice(i, 1);
      chosen = true;
      playing || redraw();
      sync();
      if (i < 0) setTimeout(() => showCurve(r.id), 160);
    },
  );
}
/* a curve that was just added comes into view, where the figure is larger than its window */
function showCurve(id) {
  const d = $("#desk"),
    sh = $("#sheet");
  if (S.mode !== "figure" || !lay || !lay.panels || !d.classList.contains("scroll")) return;
  const P = lay.panels.find((p) => p.s && p.s.id === id);
  if (!P) return;
  const u = sh.offsetHeight / lay.H,
    top = sh.offsetTop + P.r[1] * u,
    low = top + P.r[3] * u;
  if (low > d.scrollTop + d.clientHeight - 48 || top < d.scrollTop)
    d.scrollTo({ top: Math.max(0, low - d.clientHeight + 72), behavior: calm.matches ? "auto" : "smooth" });
}
function muscleList() {
  const seen = new Map();
  for (const m of D.model.muscles)
    if (!seen.has(base(m.n)))
      seen.set(base(m.n), {
        id: base(m.n),
        t: muscleName(base(m.n)),
        kind: "",
        pic: () => (sig.has("activation:" + base(m.n)) ? mini(sig.get("activation:" + base(m.n))) : null),
      });
  const rows = [...seen.values()].sort((a, b) => a.t.localeCompare(b.t));
  const all = link("Show all", () => {
    S.only = [];
    document.querySelectorAll("#dList .row").forEach((b) => b.setAttribute("aria-pressed", "false"));
    playing || redraw();
    sync();
  });
  chooser(
    "#dList",
    "Show only these muscles",
    rows,
    (r) => S.only.includes(r.id),
    (r) => {
      const i = S.only.indexOf(r.id);
      i < 0 ? S.only.push(r.id) : S.only.splice(i, 1);
      playing || redraw();
      sync();
    },
    [all],
  );
}

/* ---------- files ---------- */
async function readAll(list) {
  const files = [],
    bad = [];
  let recipe = null;
  for (const f of list) {
    const n = f.name.toLowerCase();
    try {
      if (/\.(osim|mot|sto|trc|xml|csv|txt)$/.test(n)) files.push({ name: f.name, text: await textOf(f) });
      else if (/\.vtp$/.test(n)) files.push({ name: f.name, mesh: shape.vtp(await f.text()) });
      else if (/\.stl$/.test(n)) files.push({ name: f.name, mesh: shape.stl(await f.arrayBuffer()) });
      else if (/\.obj$/.test(n)) files.push({ name: f.name, mesh: shape.obj(await f.text()) });
      else if (/\.png$/.test(n)) {
        const r = out.recipeOf(await f.arrayBuffer());
        if (r) recipe = JSON.parse(r);
        else bad.push(f.name + " holds no KineFigure settings.");
      } else if (!/^\./.test(n)) bad.push(f.name + " is not a file I can use.");
    } catch (e) {
      bad.push(f.name + ": " + e.message);
    }
  }
  return { files, bad, recipe };
}
async function dropped(dt) {
  const out = [],
    walk = async (e) => {
      if (e.isFile) out.push(await new Promise((r, j) => e.file(r, j)));
      else if (e.isDirectory) {
        const rd = e.createReader();
        for (;;) {
          const l = await new Promise((r, j) => rd.readEntries(r, j));
          if (!l.length) break;
          for (const x of l) await walk(x);
        }
      }
    },
    es = [...(dt.items || [])].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  if (!es.length) return [...dt.files];
  for (const e of es) await walk(e);
  return out;
}
async function take(list) {
  if (!list.length) return;
  $("#span").textContent = "Reading the files";
  await pause(30);
  try {
    await takeIn(list);
  } finally {
    if (D) strip();
  }
}
async function takeIn(list) {
  const isShape = (f) => /\.(vtp|stl|obj)$/i.test(f.name),
    stem = (n) => n.toLowerCase().replace(/\.\w+$/, "");
  const { files, bad, recipe } = await readAll(list.filter((f) => !isShape(f))),
    model = files.find((f) => f.text && what(f.name, f.text) === "model"),
    shapes = list.filter(isShape);
  /* only the shapes that the model names; a whole Geometry folder holds hundreds */
  if (shapes.length) {
    const text = model ? model.text : D && !D.example ? D.modelText : "",
      names = new Set(text ? Bones.names(text) : []),
      r = await readAll(shapes.filter((f) => names.has(stem(f.name))));
    files.push(...r.files);
    bad.push(...r.bad);
    if (!text) bad.push("Add the model (.osim) first, then its bone shapes.");
    else if (!r.files.length && !r.bad.length) bad.push("This model uses none of these shapes.");
  }
  if (files.length) {
    let N = waiting || (D && !D.example ? D : null);
    if (!N || (model && N.model)) {
      const own = N && N.own;
      N = new Doc(lib);
      if (own) N.own = own;
    }
    if (!N.model && !model) {
      N.hold = [...(N.hold || []), ...files];
      waiting = N;
      notes([
        ...bad.map((t) => ({ ok: false, t })),
        {
          ok: false,
          t:
            "There is no model yet. Add the .osim file that belongs to " +
            files
              .map((f) => f.name)
              .slice(0, 3)
              .join(", ") +
            ".",
        },
      ]);
      return;
    }
    const all = [...(N.hold || []), ...files],
      mf = all.find((f) => f.text && what(f.name, f.text) === "model");
    N.hold = null;
    if (mf && !(await lib.prepare(mf.text)))
      bad.push("Some bones of this model could not be loaded. Check the connection and open the files again.");
    const ok = N.load(all);
    if (!ok) {
      notes([...bad.map((t) => ({ ok: false, t })), ...N.log]);
      return;
    }
    waiting = null;
    N.log.push(...bad.map((t) => ({ ok: false, t })));
    show(N, recipe);
  } else if (recipe && D) {
    restore(recipe);
    notes([{ ok: true, t: "Settings from the picture are back." }], "done");
  } else notes(bad.map((t) => ({ ok: false, t })));
}
/* t: the moment to show; without it a mode begins as if it was just opened */
function restore(r, t) {
  const f = fresh(),
    s = r.S || {};
  S = {
    ...f,
    ...s,
    looks: { ...f.looks, ...s.looks },
    plate: { ...f.plate, ...s.plate },
    figure: { ...f.figure, ...s.figure },
    film: { ...f.film, ...s.film },
    solid: { ...f.solid, ...s.solid },
    view: Object.fromEntries(Object.keys(f.view).map((k) => [k, { ...f.view[k], ...(s.view || {})[k] }])),
  };
  const m = S.mode;
  rounder();
  hide();
  if (S.range && S.range[0] >= D.t0 - 1e-3 && S.range[1] <= D.t1 + 1e-3) setRange(...S.range, true);
  S.mode = "";
  setMode(m, t);
}
/* the side that faces the eye at first: the only one with values of muscles, or the foot that carries the body alone */
const near1 = () => D.only() || D.alone();
/* the settings that suit this movement */
function begin() {
  const left = near1() === "l";
  const free = ["film", "solid"].filter(untouched);
  if (left !== turned) for (const k of ["figure", "film", "solid"]) S.view[k].az = other(S.view[k].az);
  turned = left;
  for (const k of free) S.view[k].az = from(k === "film" ? 24 : 32);
  const q = D.lies ? SETS.over() : SETS.side();
  /* a walk is steady; of any other movement the plate shows the moments that matter */
  Object.assign(S.plate, {
    n: q.n,
    spread: q.spread,
    sticks: false,
    pace: evenPace() === "time" ? "time" : "event",
    own: null,
    trace: false,
    mine: false,
    kept: null,
  });
  Object.assign(S.figure, { pace: "event", own: null, poses: S.figure.width < 120 ? 5 : 7 });
  Object.assign(S.view.plate, view0(q.az, q.el));
  for (const k of ["film", "solid"]) Object.assign(S.view[k], { zoom: 1, px: 0, py: 0 });
  S.plate.at = lively();
  S.figure.axis = D.now && D.now.kind !== "move" ? "percent" : "time";
}
function show(N, recipe) {
  D = N;
  reelKey = "";
  idled = "";
  samplePics = {};
  sig = new Map(D.signals().map((s) => [s.id, s]));
  S.only = [];
  S.still = false;
  S.part = "whole";
  /* what the files hold colours the muscles, also if the file came later than the motion */
  if (S.by !== "off") S.by = !D.motion ? "one" : D.act ? "activation" : D.mforce ? "force" : "one";
  S.range = D.range.slice();
  roundNow = false;
  rounder();
  hush();
  S.figure.axis = D.now && D.now.kind !== "move" ? "percent" : "time";
  firstCurves();
  hide();
  if (recipe) turned = near1() === "l";
  else {
    begin();
    show1st(S.mode);
  }
  time = S.mode === "film" ? D.range[0] : lively();
  past = [];
  for (const m in clock) delete clock[m];
  here = "";
  if ($("#undo")) $("#undo").disabled = true;
  if (recipe) restore(recipe, recipe.t);
  else frame();
  dress();
  if (!READER) {
    $("#tag").textContent = D.example ? "Examples" : D.modelFile || D.model.name;
    $("#tries").hidden = !D.example;
    document.querySelectorAll(".try").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === D.example));
  }
  document.body.classList.remove("wait");
  build();
  notes(D.log, D.example ? "quiet" : "done");
  open();
}
/* a short message over the picture that goes away by itself */
let toastTimer = 0;
function brief(text, label, act) {
  const box = $("#toast");
  clearTimeout(toastTimer);
  box.replaceChildren(
    el("span", { text }),
    el("button", {
      type: "button",
      text: label,
      onclick: () => {
        box.hidden = true;
        if (act) act();
      },
    }),
  );
  box.hidden = false;
  toastTimer = setTimeout(() => (box.hidden = true), 9000);
}
/* what was read and what is odd. After a good read the picture stays in view and a short message points to the notes. */
function notes(l, how = "look") {
  if (READER) return;
  const u = $("#log"),
    mark = (ok) => {
      const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      s.setAttribute("viewBox", "0 0 12 12");
      s.setAttribute("aria-hidden", "true");
      const p = document.createElementNS(s.namespaceURI, "path");
      p.setAttribute("d", ok ? "M2 6.5 5 9.5 10.5 2.5" : ok === false ? "M6 1.5V7.5M6 9.5V11" : "M3 6H9");
      s.append(p);
      return s;
    };
  /* three kinds of lines: read, look at this, and what there is to know */
  u.replaceChildren(
    ...l.map((x) =>
      el(
        "li",
        { class: x.ok ? "ok" : x.ok === false ? "look" : "info" },
        mark(x.ok),
        x.act
          ? el(
              "span",
              {},
              x.t + " ",
              el("button", {
                type: "button",
                class: "inline",
                text: x.act.label,
                onclick: () => {
                  if (D && D.readAs(x.act.name, x.act.deg)) show(D);
                },
              }),
            )
          : el("span", { text: x.t }),
      ),
    ),
  );
  const n = how === "quiet" ? 0 : l.filter((x) => x.ok === false).length;
  $("#count").textContent = n ? (n === 1 ? "1 note" : n + " notes") : "";
  $("#files").setAttribute("aria-label", n ? `Open files, ${n} ${n === 1 ? "note" : "notes"}` : "Open files");
  if (how === "look" && !$("#dFiles").open) openBox($("#dFiles"));
  if (how === "done") {
    /* with notes the list stays open, so that nobody misses them */
    if (n) {
      if (!$("#dFiles").open) openBox($("#dFiles"));
      $("#hLog").scrollIntoView({ block: "start" });
    } else {
      $("#dFiles").close();
      const miss = (D && D.miss) || [];
      brief(miss.length ? `Read. Not in these files: ${miss.join(" and ")}.` : "Everything was read.", "What was read", () =>
        openBox($("#dFiles")),
      );
    }
  }
}

/* ---------- saving ---------- */
let saver = null,
  stopSave = false;
const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"],
  num = (n) => words[n] || String(n),
  cap = (s) => s[0].toUpperCase() + s.slice(1);
/* the picture as it is now, or as it would be */
const made = () => lay || make(opts(), moving() ? time : D.range[0]);
/* a caption that says what is in the picture, and where the numbers come from */
/* why the poses stand where they stand */
function reasons(ts) {
  const E = events(D),
    mid = ts.slice(1, -1),
    why = mid
      .map((t) => {
        const l = E.filter((e) => Math.abs(e.t - t) < 1e-4).sort((p, q) => q.w - p.w);
        return l.length ? `${l[0].say[0].toLowerCase() + l[0].say.slice(1)} (${secs(t)})` : null;
      })
      .filter(Boolean),
    rest = mid.length - why.length;
  return (
    "Poses: start, end" +
    (why.length ? ", " + why.join(", ") : "") +
    (rest ? `; ${num(rest)} more ${rest === 1 ? "fills the gap" : "fill the gaps"} with most movement` : "") +
    "." +
    /* one sentence for all of them, where the picture and the file count from different starts */
    (why.length && Math.abs(D.range[0] - D.t0) > 1e-6 ? " Times count from the start of the shown part." : "")
  );
}
function caption(lay = made()) {
  const o = opts(),
    [a, b] = D.range,
    s = [],
    m = S.mode,
    v = S.view[m],
    q = L(),
    vw =
      Math.abs(v.el) < 0.01
        ? { 0: "seen from the right side", 90: "seen from the front", 180: "seen from the left side", 270: "seen from the back" }[
            Math.round(v.az) % 360
          ] || "seen at an angle"
        : "seen at an angle",
    /* where the picture counts from the start of the shown part, every time of the file says that it is one */
    ofFile = Math.abs(a - D.t0) > 1e-6 ? " of the file" : "",
    span = `${a.toFixed(2)} to ${b.toFixed(2)} s${ofFile}`,
    cy = called(D.now).text,
    said = () => lay.times.map((t) => (t - a).toFixed(2)).join(", ") + " s",
    main = mainSide(D, o),
    near = sideWord[main],
    far = main === "r" ? "left" : "right",
    n = lay && lay.times ? lay.times.length : o.n,
    sticks = m === "plate" && S.plate.sticks,
    score = m === "figure" && o.sigs.some((x) => x.kind === "score"),
    step = stepOf(b - a),
    every = sticks && lay && n > 1 ? +(lay.times[1] - lay.times[0]).toFixed(3) : ((b - a) / Math.max(1, n - 1)).toFixed(2);
  if (m === "plate" || m === "solid") {
    if (!D.motion) s.push(`The model in its default pose, ${vw}.`);
    else if (m === "solid" || n === 1)
      s.push(`One moment of ${cy} (${span}), ${secs(lay ? lay.times[0] : time)} after its start, ${vw}.`);
    else
      s.push(
        /* stick figures always follow each other in equal steps of time */
        `${cap(num(n))} moments of ${cy} (${span}${sticks || o.pace === "time" ? `, one every ${every} s` : ""}), ${vw}.` +
          (o.pace === "move" && !sticks ? " The joints move equally far from one pose to the next." : "") +
          (o.pace === "event" && lay && !sticks ? " " + reasons(lay.times) : "") +
          (o.pace === "own" && lay && !sticks ? ` The poses were chosen by hand: ${said()}.` : "") +
          (o.spread > 0.02 ? " They are pulled apart for clarity; numbers and marks under the ground give the time." : ""),
      );
  }
  /* names the muscles without a value, and those without one for a part of the time */
  const lacking = (S1) => {
    const w = without(D, o, S1),
      what = S1.word === "muscle force" ? "force" : S1.word,
      clay = shades(D, o) && o.muscles ? `; ${q.id === "line" ? "light grey" : "the colour of clay"} means no value.` : ".",
      named = (l) => {
        const no = [];
        for (const x of l) {
          const k = muscleName(base(x.n)).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()),
            e = no.find((q) => q.k === k) || (no.push({ k, s: [] }), no[no.length - 1]);
          if (sideWord[sideOf(x.n)]) e.s.push(sideWord[sideOf(x.n)]);
        }
        const names = no.map((q) => q.k + (q.s.length ? ` (${q.s.join(" and ")})` : ""));
        return listed(names.slice(0, 4)) + (names.length > 4 ? ` (and ${num(names.length - 4)} more)` : "");
      };
    if (w.all.length) s.push(`The file holds no ${what} for ${named(w.all)}${clay}`);
    if (w.some.length)
      s.push(`For a part of this time the file holds no ${what} for ${named(w.some)}${w.all.length ? "." : clay}`);
  };
  let rows = [];
  /* a gait cycle with an end for which no force was measured */
  const loose = () => {
    const g = D.motion && Math.abs(a - (D.now ? D.now.a : NaN)) < 1e-6 && Math.abs(b - D.now.b) < 1e-6 ? guessed(D.now) : "";
    if (g)
      s.push(
        `The landing at the ${g} of the cycle ${g.includes(" and ") ? "were" : "was"} estimated from the place of the foot; no force was measured for ${g.includes(" and ") ? "them" : "it"}.`,
      );
  };
  if (m === "plate" || m === "solid") loose();
  if (m === "figure" && !D.motion) s.push(`The model in its default pose, ${vw}.`);
  if (m === "figure" && D.motion) {
    s.push(`${cap(cy)} (${span}), ${vw}. Each of the ${num(n)} poses stands above its own moment on the curves.`);
    loose();
    if (o.pace === "own" && lay) s.push(`The poses were chosen by hand: ${said()}.`);
    if (o.pace === "event" && lay) s.push(reasons(lay.times));
    if (lay && lay.panels) {
      /* the strong line is the side of the shown part, or the first plate where the force file names no side */
      const two = lay.panels.filter((p) => p.sides && p.sides.length > 1),
        plates = two.find((p) => p.sides.every((k) => !sideWord[k])),
        plate = (k) => k.replace(/^p/, "plate ");
      if (two.some((p) => p.sides.includes("r") && p.sides.includes("l")))
        s.push(`Strong lines: ${near} side; pale lines: ${far} side.`);
      if (plates)
        s.push(
          `The force file names no side for its plates. In the force curves the strong line is ${plate(plates.sides[0])}, ${
            plates.sides.length > 2 ? "the pale lines are the others" : "the pale line " + plate(plates.sides[1])
          }.`,
        );
    }
    if (S.contact && lands(D)) s.push("Bars: foot on the ground (upward ground reaction force above 20 N).");
    rows = score && lay ? (lay.panels.find((p) => p.rows) || { rows: [] }).rows : [];
    const B = rows.length ? bandsOf(D, o) : null,
      weight = B && B.force;
    if (rows.length)
      s.push(
        `Bands: ${!weight ? "activation" : B.word === "muscle force" ? "force" : B.word} of the ${num(rows.length)} ${S.only.length ? "chosen " : ""}muscles${whose(rows) ? " of the " + whose(rows) : ""}${S.only.length ? "" : weight ? " with the highest forces on average" : " that are most active on average"}${rows.legs ? ", from the hip to the foot" : ""}.${L().id === "line" ? " A band is as thick as its value." : " A band is as high as its value."}` +
          (lay.panels.some((p) => p.rows && p.rows.some((r) => r.y.some((v) => v > 0.995))) && !weight
            ? ` A line ${S.figure.width < 120 ? "below" : "above"} a band: activation at 1${D.over() ? " or more" : ", the most that the model allows"}.`
            : ""),
      );
    if (rows.length) lacking(bandsOf(D, o));
    if (D.emg && S.emg && o.sigs.some((x) => x.kind === "activation" && D.emg.map[x.b]))
      s.push(
        `Dashed: measured surface EMG of the ${sideWord[D.emgSide] || "right"} leg, scaled to its highest value in the file.`,
      );
  }
  if (m === "film")
    s.push(
      `${cap(cy)} (${span}), shown at ${S.film.slow === 1 ? "real speed" : "1/" + S.film.slow + " of real speed"}.` +
        (lay && lay.tiles.length && (lay.tiles[0].marks || []).length
          ? ` Outlined on the body: the ${lay.tiles[0].marks.length > 1 ? "muscles whose curves are" : "muscle whose curve is"} shown.`
          : ""),
    );
  if (m === "film") loose();
  if (sticks)
    s.push(
      `Lines from joint centre to joint centre; ${q.id === "black" ? "white" : "black"}: ${near} leg, ${near} arm and trunk; grey: ${far} leg. A strong figure every ${lasts(5 * rhythm(D, o.n))}, a thin one every ${lasts(rhythm(D, o.n))}.`,
    );
  if (o.trace && m === "plate" && n > 1) s.push("Fine lines with dots: ways of the joint centres, one dot every 20 ms.");
  if (o.marks) s.push("Dots: skin markers.");
  if (o.muscles && !sticks && D.model.muscles.length) {
    const c = shades(D, o),
      act = c && !c.force,
      word = c && (c.word === "muscle force" ? "force" : c.word);
    const T = c && c.A.T,
      times = T && `${T.t[0].toFixed(2)} to ${T.t[T.n - 1].toFixed(2)} s${ofFile}`,
      clay = q.id === "line" ? "light grey" : "the colour of clay",
      none = T && (T.t[0] > b || T.t[T.n - 1] < a);
    if (none)
      s.push(
        `The values of the ${c.word} (${c.A.n}) cover ${times}. They say nothing about the time that is shown, so all muscles have ${clay}.`,
      );
    else if (c)
      s.push(
        (c.A.holds && c.A.holds.guess
          ? `Muscles are coloured by the numbers in ${c.A.n}, read as ${word}${act ? " because they lie between 0 and 1" : " in newtons because they go above 1"}; the file does not say what it holds. The scale runs${act ? " from 0 to 1" : ` from 0 to ${fmt(c.max)} N`}.`
          : `Muscles are coloured by the ${word} that was calculated for the model (${c.A.n})${act ? ", from 0 to 1" : `, from 0 to ${fmt(c.max)} N`}.`) +
          (q.id === "line"
            ? ` In this look the share of black gives the value; at ${act ? 1 : fmt(c.max) + " N"} a little white stays.`
            : ""),
      );
    else if (S.by === "one") s.push("All muscles have the same colour; it stands for no value.");
    if (c && !none && !(rows && rows.length)) lacking(c);
    if (c && !none && D.misses(T, a, b))
      s.push(`The values cover ${times}; at other times the muscles have no value and ${clay}.`);
    if (act) {
      const one = m === "solid" || (m === "plate" && n === 1),
        full = atLimit(one && lay ? lay.times[0] : null);
      if (full.length)
        s.push(
          `${one ? "At this moment" : "At times"} ${listed(full.slice(0, 4))}${full.length > 4 ? ` (and ${num(full.length - 4)} more)` : ""} ${full.length === 1 ? "is" : "are"} at 1${D.over() ? " or more, where the colours end" : ", the most that the model allows"}.`,
        );
    }
    if (m === "plate" && n > 1 && !sticks && lay)
      s.push(
        `Where poses overlap, ${{ near: "the nearer one", work: act ? "the one whose muscles are more active" : "the one with the higher muscle forces", late: "the later one" }[lay.order]} is in front.`,
      );
    if (D.body.flesh && !S.plain)
      s.push(
        "Shapes of the leg muscles: BodyParts3D, \u00a9 The Database Center for Life Science licensed under CC Attribution 4.0 International, fitted to the bones and muscle paths of the model; they were not measured in the participant." +
          (D.model.muscles.some((_, i) => !D.body.flesh.has.has(i))
            ? " Other muscles are spindles; their volume is worked out from the model: maximum isometric force divided by 60 N/cm\u00b2 (a choice of this page), times optimal fibre length."
            : ""),
      );
    else if (S.size > 0.05)
      s.push(
        "Muscle thickness follows a volume worked out from the model: maximum isometric force divided by 60 N/cm\u00b2 (a choice of this page, the value of Rajagopal et al. 2016), times optimal fibre length; a short, strong muscle is drawn thinner than that" +
          (S.size < 1 ? `. All are reduced to ${Math.round(S.size * 100)} %` : "") +
          ". Thickness was not measured in the participant.",
      );
    if (S.only.length)
      s.push(`Only ${S.only.map((x) => muscleName(x).toLowerCase()).join(", ")} ${S.only.length === 1 ? "is" : "are"} shown.`);
  }
  /* a force on a hand or a seat is no ground reaction force */
  const grf = D.force && D.force.list.every((f) => f.foot) ? "ground reaction force" : "the forces in the force file",
    grf1 = grf.replace(/^the /, ""),
    /* from which size on the thin lines are drawn (stage.js least and firm) */
    from =
      (0.2 * 9.81 * (D.model.mass || 0) >= 20 ? "from 20 % of body weight on" : "from 20 N on") +
      (D.force && D.force.list.some((f) => !f.foot) ? " (a force that does not act on a foot: always)" : "");
  if (S.lines && D.force)
    s.push(
      (m === "plate" && n > 1 && !sticks
        ? `Arrows: ${grf} at each pose. Thin lines: the same force every ${step >= 1 ? step + " s" : Math.round(step * 1000) + " ms"}, ${from}; a curve joins their ends.`
        : m === "plate" && sticks
          ? `Thin lines: ${grf1} every ${step >= 1 ? step + " s" : Math.round(step * 1000) + " ms"}, ${from}; a curve joins their ends.`
          : `Arrows: ${grf}.`) +
        (loaded(D).filter((x) => sideWord[x]).length > 1
          ? ` Strong blue: ${near} foot; pale: ${far} foot.`.replace("Strong blue", q.id === "line" ? "Black" : "Strong colour")
          : "") +
        (D.motion && D.misses(D.force.T, a, b)
          ? ` The values of the force cover ${D.force.T.t[0].toFixed(2)} to ${D.force.T.t[D.force.T.n - 1].toFixed(2)} s${ofFile}; at other times no force is drawn.`
          : ""),
    );
  if (D.body.off.size && !S.still && D.still.size) s.push("Body parts without recorded movement are not shown.");
  s.push(
    `Model: ${D.model.name}, ${D.model.muscles.length} muscles${D.model.mass ? ", " + D.model.mass.toFixed(1) + " kg" : ""}.` +
      (TRIES[D.example] ? " " + TRIES[D.example].from : "") +
      ` Drawn with KineFigure ${VERSION} from OpenSim files.`,
  );
  return s.filter(Boolean).join(" ");
}
const listed = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join("; ") + "; " + l[l.length - 1]);
/* muscles that reach an activation of 1 in the part that is shown, or at one moment */
function atLimit(t) {
  const T = D.act && D.act.T,
    [a, b] = D.range,
    l = new Map();
  if (!T) return [];
  for (const m of D.model.muscles) {
    const c = D.act.map[m.n],
      k = base(m.n);
    if (!c || (S.only.length && !S.only.includes(k))) continue;
    let q = 0,
      n = 0;
    if (t !== null && t !== undefined) q = valueAt(T, c, t) > 0.995 ? (n = 1) : 0;
    else
      for (let i = 0; i < T.n; i++)
        if (T.t[i] >= a && T.t[i] <= b) {
          n++;
          if (T.c[c][i] > 0.995) q++;
        }
    if (!q || q < 0.01 * n) continue;
    const x = l.get(k) || { w: 0, s: [] };
    x.w = Math.max(x.w, q / n);
    x.s.push(sideWord[sideOf(m.n)]);
    l.set(k, x);
  }
  return [...l]
    .sort((x, y) => y[1].w - x[1].w)
    .map(([k, x]) => muscleName(k).toLowerCase() + (x.s.filter(Boolean).length ? ` (${x.s.filter(Boolean).join(" and ")})` : ""));
}
/* the window that holds the body from the hips to the feet, for a layout with one body */
/* top, low: shares of the page that must stay free at the upper and lower edge, for the first line, the newtons and the scale */
function legsOf(w, P, f = 0.9, t = null, top = 0, low = 0) {
  const up = new Set(upperBodies());
  let a = 1e9,
    b = -1e9,
    c = 1e9,
    d = -1e9;
  for (const x of D.body.box) {
    const n = D.body.names[x.body];
    if (up.has(n) || n === "ground" || D.body.off.has(n) || !P.B[n]) continue;
    for (const q of x.c) {
      const s = w.project(xp(P.B[n], q));
      a = Math.min(a, s[0]);
      b = Math.max(b, s[0]);
      c = Math.min(c, s[1]);
      d = Math.max(d, s[1]);
    }
  }
  if (!(b > a)) return { zoom: 1, px: 0, py: 0, wide: 0.5 };
  /* the arrows of the ground force belong to the picture with their tips */
  const o = opts();
  if (t !== null && o.lines && D.force)
    for (const g of D.forcesAt(t)) {
      const s = w.project(add(g.P, mulS(g.F, o.fl / D.maxForce())));
      c = Math.min(c, s[1] - 0.01);
      a = Math.min(a, s[0]);
      b = Math.max(b, s[0]);
    }
  const zoom = Math.max(1, Math.min(f / (b - a), (f * (1 - top - low)) / (d - c)));
  return {
    zoom,
    px: (a + b) / 2 - 0.5,
    py: (c + d) / 2 - 0.5 - (top - low) / 2 / zoom,
    /* how wide the legs are for their height, on a page as wide as it is high */
    wide: (b - a) / (d - c),
  };
}
/* one pose from the hips to the feet: a picture of its own for Blender. It is as wide as the legs and the names beside them need. */
/* The side from which the muscles that matter show most: the body is drawn small from several sides and the places are counted at which
   they are seen. For a film: the muscles whose curves are shown, at the moments of their peaks. Otherwise: all muscles, each counted
   by the square of its activation, at the most active moment. A view from the front, with the face, wins if both are about equal. */
const SIDES = [24, 42, 60, -24, -42, 156, 138, 120, 204, 222];
function bestSide(m) {
  const A = D.act || D.mforce;
  if (!D.motion || !A || S.by === "off") return null;
  const [a, b] = D.range,
    q = opts(),
    main = mainSide(D, q),
    mus = D.model.muscles,
    val = (i, t) => ((A.map[mus[i].n] && valueAt(A.T, A.map[mus[i].n], t)) || 0) / (A.max || 1),
    want = new Map();
  if (m === "film")
    for (const s of q.sigs)
      if (s.kind === "activation" || s.kind === "mforce") {
        const i = muscleOf(D, s, main);
        if (i < 0) continue;
        const N = 60,
          y = [...Array(N + 1)].map((_, j) => val(i, a + ((b - a) * j) / N));
        const t = a + ((b - a) * y.indexOf(Math.max(...y))) / N,
          whole = (n) => base(n).replace(/\d+$/, "");
        /* all parts of the same muscle */
        mus.forEach((x, j) => whole(x.n) === whole(mus[i].n) && sideOf(x.n) === sideOf(mus[i].n) && want.set(j, t));
      }
  if (m === "film" && !want.size) return null;
  const ts = want.size ? [...new Set(want.values())] : [lively()],
    o = {
      ...q,
      sigs: [],
      mark: false,
      names: false,
      legend: false,
      solid: true,
      moving: false,
      head: 0,
      sway: 0,
      zoom: 1,
      px: 0,
      py: 0,
      ratio: 0.8,
      persp: 22,
    };
  let best = null;
  for (const az of SIDES) {
    let n = 0;
    for (const t of ts) {
      const w = press.who(D, o, L(), film(D, { ...o, az, el: m === "film" ? 6 : 5 }, L(), t), 240);
      for (let i = 0; i < w.id.length; i++) {
        const k = w.id[i] - 1;
        if (k < 0 || !w.flesh[i] || k >= mus.length) continue;
        n += want.size ? (want.get(k) === t ? 1 : 0) : val(k, t) ** 2;
      }
    }
    n *= 1 + 0.12 * Math.sin((az * Math.PI) / 180);
    if (!best || n > best.n) best = { az, n };
    if (window.kinefigureTell) console.log(m, az, Math.round(n));
  }
  return best && best.n > 0 ? best.az : null;
}
/* the start view of the film and of the 3D view; a view that somebody chose stays */
const aimed = {};
const untouched = (m) => {
  const v = S.view[m],
    [az, el] = m === "film" ? [24, 6] : [32, 8];
  return v.zoom === 1 && v.el === el && [az, other(az), aimed[m]?.az].includes(v.az);
};
function show1st(m) {
  if (READER || !D || (m !== "film" && m !== "solid") || aimed[m]?.of === D.tables || !untouched(m)) return;
  const az = bestSide(m) ?? S.view[m].az;
  aimed[m] = { of: D.tables, az };
  S.view[m].az = az;
}
/* what the newtons and the scale need at the lower edge, as a share of the height */
function below(ratio, z) {
  const l = lay && lay.k === "solid" ? lay : null,
    A = ratio || (l ? l.W / l.H : 1.5);
  return ((z || opts().text || 1) * 19) / ((A >= 1 ? 320 : 320 * Math.max(0.6, A)) / A);
}
function closeUp(o) {
  const t = moving() ? time : S.plate.n === 1 && S.mode === "plate" && lay ? lay.times[0] : lively(),
    v = S.mode === "solid" ? S.view.solid : view0(bestSide("solid") ?? from(24), 4),
    q = {
      ...o,
      ...v,
      solid: true,
      moving: false,
      sticks: false,
      ratio: 1,
      persp: 22,
      sigs: [],
      sway: 0,
      ruler: true,
      trace: false,
      head: 0,
      text: 0.95,
      zoom: 1,
      px: 0,
      py: 0,
      ...(O.letters ? {} : { names: false, legend: false }),
    },
    /* without letters: upright like a cover, the legs a little lower */
    look = (ratio) =>
      legsOf(
        film(D, { ...q, ratio }, L(), t).whole,
        D.pose(t),
        0.92,
        t,
        O.letters ? 0.01 : 0.2,
        O.letters ? below(ratio, q.text) : 0.03,
      ),
    { wide } = look(1),
    side = 0.42,
    A = !O.letters ? 0.8 : Math.max(0.8, Math.min(1.6, 0.86 * wide + side < 1 ? 0.86 * wide + side : (0.86 * wide) / (1 - side))),
    { zoom, px, py } = look(A),
    z = { ...q, ratio: A, zoom, px, py };
  const l = film(D, z, L(), t);
  if (l.wants) l.wants.free = true;
  return { o: z, l };
}
const recipe = () => JSON.stringify({ kinefigure: VERSION, model: D.modelFile, files: (D.tables || []).map((t) => t.n), S });
const fileName = (e) =>
  `${(D.example ? "example_" + D.example : (D.modelFile || "kinefigure").replace(/\.osim$/i, "")).replace(/[^\p{L}\p{N} ._-]+/gu, "_")}_${{ plate: "poses", figure: "curves", solid: "3D" }[S.mode] || S.mode}.${e}`;
const O = { dpi: 600, mm: 190, px: 3840, film: 1080, fps: 30, repeat: 3, letters: true };
function saving(jump) {
  const d = $("#dSave"),
    m = S.mode,
    o = forFile(),
    l = make(o, moving() ? time : D.range[0]),
    mm = () => (m === "figure" ? l.W : O.mm),
    px = () => [Math.round((mm() / 25.4) * O.dpi), Math.round(((mm() / 25.4) * O.dpi * l.H) / l.W)];
  syncs = syncs.filter((f) => !f.save);
  const n0 = syncs.length,
    b = (t, note, f) =>
      el("button", { type: "button", class: "kind", onclick: f }, el("b", { text: t }), el("span", { text: note })),
    body = [],
    film1 = () => {
      const F = () => Math.round((D.range[1] - D.range[0]) * S[m].slow * O.fps) * O.repeat,
        size = el("p", { class: "note" });
      syncs.push(() => {
        const s = F() / O.fps;
        size.textContent = `${s.toFixed(1)} s long, ${F() / O.repeat} pictures to draw.`;
      });
      return [
        el(
          "div",
          { class: "opt" },
          el("h3", { text: m === "film" ? "Size" : "Film of the whole movement" }),
          seg(
            "Size",
            [
              [1080, "1080p"],
              [1440, "1440p"],
              [2160, "4K"],
            ],
            () => O.film,
            (v) => (O.film = v),
          ),
          seg(
            "Pictures per second",
            [
              [30, "30 pictures per second"],
              [60, "60"],
            ],
            () => O.fps,
            (v) => (O.fps = v),
          ),
          slide("Play it", {
            min: 1,
            max: 8,
            get: () => O.repeat,
            set: (v) => (O.repeat = v),
            show: (v) => (v === 1 ? "once" : v + " times"),
          }),
        ),
        size,
        el(
          "div",
          { class: "kinds" },
          b("MP4", "for PowerPoint, Keynote and the web", () => run("mp4")),
        ),
      ];
    },
    still = () => {
      const size = el("p", { class: "note" });
      syncs.push(() => {
        const [w, h] = px();
        /* in Curves the width belongs to the figure itself, so it is chosen in the settings and not here */
        size.textContent =
          `${mm()} \u00d7 ${Math.round((mm() * l.H) / l.W)} mm, ${w} \u00d7 ${h} pixels` +
          (m === "figure" ? ". The width is set in the settings, under Width on paper." : "");
      });
      return [
        m === "figure"
          ? null
          : el(
              "div",
              { class: "opt" },
              el("h3", { text: m === "plate" ? "Width on paper" : "Picture of this moment" }),
              seg(
                "Width on paper",
                [
                  [90, "90 mm"],
                  [140, "140 mm"],
                  [190, "190 mm"],
                ],
                () => O.mm,
                (v) => (O.mm = v),
              ),
            ),
        el(
          "div",
          { class: "opt" },
          m === "plate" || m === "figure" ? el("h3", { text: "Resolution" }) : null,
          seg(
            "Resolution",
            [
              [300, "300 dpi"],
              [600, "600 dpi"],
              [1000, "1000 dpi"],
            ],
            () => O.dpi,
            (v) => (O.dpi = v),
          ),
        ),
        size,
        el(
          "div",
          { class: "kinds" },
          b("PDF", "for the manuscript: letters and curves stay sharp", () => run("pdf")),
          b("TIFF", "for journals that ask for it", () => run("tif")),
          b("SVG", "to edit in Illustrator or Inkscape", () => run("svg")),
          b("PNG", "at this resolution", () => run("png")),
          b("PNG for a slide", O.px + " pixels wide", () => run("slide")),
        ),
      ];
    };
  if (m === "film")
    body.push(
      ...film1(),
      el(
        "div",
        { class: "kinds more" },
        b("PNG", "this moment as a picture", () => run("still")),
      ),
    );
  else body.push(...still(), ...(m === "solid" && D.motion ? film1() : []));
  /* the same scene for Blender: folded, at the end of the window */
  const blender = l.tiles.length
    ? el(
        "details",
        { id: "blender", open: jump === "blender" },
        el("summary", {}, el("b", { text: "Blender" }), el("span", { text: "for the finest pictures" })),
        el("p", {
          class: "note",
          text: "It rebuilds this picture as a scene in Blender, a free 3D program, which follows every ray of light. Bones, muscles, forces, colours and view are those of this page; every muscle carries its name and its activation.",
        }),
        el(
          "div",
          { class: "kinds" },
          b(
            "Scene",
            m === "figure"
              ? "the row of poses, without the curves"
              : m === "plate" && l.times.length > 1
                ? "all poses of this picture"
                : "this pose",
            () => run("scene"),
          ),
          b("Close-up", "one pose, from the hips to the feet", () => run("close")),
          moving() && D.motion ? b("Moving scene", "the whole movement, about " + reelSize() + " MB", () => run("reel")) : null,
        ),
        tick1(
          "With names, time and scale",
          () => O.letters,
          (v) => (O.letters = v),
          "Without them the close-up has the upright format of a cover. In Blender they can also be hidden: collection Letters.",
        ),
        el("p", { class: "name", text: "How to open it" }),
        el(
          "ol",
          {},
          el("li", { text: "Unzip the file. The program (.py) and its data (.kinefigure) must stay side by side." }),
          el("li", { text: "Open Blender (version 3.6 or later; it is free on blender.org) and go to the tab Scripting." }),
          el("li", { text: "Press Open, choose the .py file, and press the triangle (Run Script)." }),
          el("li", { text: "Press F12 to render. For a film: Render, Render Animation." }),
        ),
        el("p", {
          class: "note",
          text: "The program is short and can be read in any text editor before you run it. It adds a new scene and leaves your other scenes alone.",
        }),
      )
    : null;
  const text = el("textarea", { class: "cap", id: "captext", rows: 9, "aria-label": "Text for the caption" }),
    copy = el("button", {
      type: "button",
      class: "link",
      text: "Copy the text",
      onclick: async () => {
        try {
          await navigator.clipboard.writeText(text.value);
          copy.textContent = "Copied";
        } catch {
          text.select();
          copy.textContent = "Marked, now copy it";
        }
        setTimeout(() => (copy.textContent = "Copy the text"), 2400);
      },
    });
  text.value = text.dataset.auto = caption(l);
  const web = el(
    "div",
    { class: "opt" },
    el("h3", { text: "Web page" }),
    el("p", {
      class: "note",
      text: "One file for a supplement, or behind a code on a poster. Readers can go around the body, come closer, play it and point at muscles, also without internet. It holds the model and the shown part of the recording, so share it only if you may share those.",
    }),
    el("label", { for: "pagetitle", class: "name", text: "Title of the page" }),
    el("input", {
      type: "text",
      id: "pagetitle",
      class: "field",
      value: TRIES[D.example] ? TRIES[D.example].title : "Figure 1",
    }),
    el("button", { type: "button", class: "link", text: "Save the web page", onclick: () => run("html") }),
  );
  for (let i = n0; i < syncs.length; i++) syncs[i].save = true;
  d.replaceChildren(
    ...[
      top(d, "Save"),
      ...body,
      el("p", { id: "saved", role: "status" }),
      m === "film"
        ? null
        : el("p", {
            class: "note",
            text: finger.matches
              ? "A PNG remembers its settings. Open it here again and you can go on where you stopped."
              : "A PNG remembers its settings. Drop it on this page and you can go on where you stopped.",
          }),
      el("div", { class: "opt" }, el("h3", { text: "Text for the caption" }), text, copy),
      web,
      blender,
    ].filter(Boolean),
  );
  sync();
  if (!d.open) openBox(d);
  /* the caption shows all of its text: a box that scrolls inside a window that scrolls is hard to read, most of all on a phone */
  const whole = () => {
    text.style.height = "auto";
    if (text.scrollHeight) text.style.height = text.scrollHeight + 2 + "px";
  };
  text.addEventListener("input", whole);
  whole();
  if (jump) $("#" + jump).scrollIntoView({ block: "start" });
}
/* how large the file of a moving scene gets, roughly: about a quarter of a megabyte for every moment */
const reelSize = () =>
  Math.max(5, Math.round((filmTimes(D).times.length * (S.by === "off" ? 0.01 : D.model.muscles.length * 0.0029) + 2) / 5) * 5);
async function run(kind) {
  if (saver) return;
  const d = $("#dSave"),
    msg = $("#saved"),
    o = forFile(),
    q = L(),
    bar = el("progress", { max: 1, value: 0 }),
    t = el("span", { text: "Drawing" }),
    stop = el("button", { type: "button", class: "plain", text: "Stop", onclick: () => (stopSave = true) });
  stopSave = false;
  saver = kind;
  const was = playing;
  playing = false;
  d.classList.add("busy");
  msg.replaceChildren(bar, t, stop);
  const step = async (f) => {
    bar.value = f;
    t.textContent = Math.round(f * 100) + " %";
    await pause(0);
    return !stopSave;
  };
  try {
    let blob, name;
    const l =
        kind === "scene" || kind === "close" || kind === "html"
          ? make(o, time)
          : nameUp(make(o, moving() ? time : D.range[0]), o),
      mm = S.mode === "figure" ? l.W : O.mm,
      k = ((O.dpi / 25.4) * mm) / l.W,
      n = level().save,
      title = `${{ plate: "Poses", figure: "Curves", film: "Film", solid: "3D view" }[S.mode]}, ${D.model.name}`,
      words = $("#captext") ? $("#captext").value : caption();
    await pause(30);
    if (kind === "html") {
      t.textContent = "Packing";
      blob = await webpage(D, S, $("#pagetitle").value.trim() || "KineFigure", $("#captext").value, {
        edited: $("#captext").value.trim() !== $("#captext").dataset.auto.trim(),
        t: time,
      });
      name = fileName("html");
    } else if (kind === "scene" || kind === "close" || kind === "reel") {
      t.textContent = "Building the scene";
      const f = await (await fetch("data/pdffont-archivo.json")).json(),
        fonts = { r: f.r.ttf, b: f.b.ttf },
        width = wide,
        reel = kind === "reel" ? filmTimes(D) : null,
        near = kind === "close" ? closeUp(o) : null,
        v = near
          ? (complete(near.l, near.o), near.l)
          : reel
            ? make({ ...o, sigs: [], names: false, still: true, sway: S.mode === "film" ? o.sway : 0 }, D.range[0])
            : S.mode === "film"
              ? make({ ...o, sigs: [] }, time)
              : nameUp(l, o);
      if (reel) {
        const M = S[S.mode];
        reel.cams = reel.times.map((u) => make({ ...o, sigs: [], names: false }, u).cam);
        Object.assign(reel, { fps: O.fps, slow: M.slow || 4 });
      }
      const stem = fileName("x").slice(0, -2) + (reel ? "_moving" : near ? "_close" : "");
      blob = await blend(D, near ? near.o : o, q, v, {
        film: reel,
        title,
        /* the outline on the body belongs to the curves, which are not in the scene */
        words: words.replace(/ Outlined on the body: [^.]* shown\./, ""),
        px: O.px,
        width,
        fonts,
        name: stem,
        bare: !O.letters,
        tick: step,
      });
      name = stem + "_blender.zip";
    } else if (kind === "pdf") {
      const font = await (await fetch(faceNow().file)).json();
      blob = await out.pdf(press, D, o, q, l, mm, O.dpi, n, font, title, words, step);
      name = fileName("pdf");
    } else if (kind === "svg") {
      blob = await out.svg(press, D, o, q, l, mm, O.dpi, n, title, words, step);
      name = fileName("svg");
    } else if (kind === "mp4") {
      /* the 3D view has the shape of the screen; its film is 16 to 9 */
      const r = S[S.mode].ratio || 16 / 9,
        h = r >= 1 ? O.film : Math.round(O.film / r),
        w = r >= 1 ? Math.round(O.film * r) : O.film;
      blob = await out.mp4(press, D, { ...o, ratio: r }, q, {
        w,
        h,
        fps: O.fps,
        slow: S[S.mode].slow,
        repeat: O.repeat,
        n: level().film,
        tick: step,
      });
      name = fileName("mp4");
    } else {
      const kk = kind === "slide" ? O.px / l.W : kind === "still" ? (l.W >= l.H ? 3840 : 2160) / l.W : k,
        c = await out.pixels(press, D, o, q, l, kk, n, step);
      if (c) {
        const dpi = kind === "slide" || kind === "still" ? 0 : O.dpi;
        blob = kind === "tif" ? await out.tiff(c, O.dpi, words) : await out.png(c, dpi, recipe());
        name = fileName(kind === "tif" ? "tif" : "png");
      }
    }
    if (!blob) msg.textContent = "Stopped.";
    else {
      const r = await give(blob, name);
      msg.textContent = r;
    }
  } catch (e) {
    console.error(e);
    msg.textContent = e && e.message ? e.message : "That did not work.";
  }
  saver = null;
  d.classList.remove("busy");
  if (was) play(true);
  else redraw();
}
/* hands a file to the person: through Claude where this page runs there, otherwise as a normal download */
let give = async (blob, name) => {
  const mb = (blob.size / 1048576).toFixed(1) + " MB";
  window.lastFile = { blob, name };
  if (window.claude && window.claude.use) {
    const d = await window.claude.use("downloads");
    if (!d) return "This view cannot save files. Open the page on claude.ai in a browser.";
    try {
      await d.save({ filename: name, data: blob });
      return `${name}, ${mb}`;
    } catch (e) {
      return e.code === "declined"
        ? "Not saved."
        : e.code === "too_large"
          ? "This file is too large for this view. Choose a lower resolution."
          : e.code === "rate_limited"
            ? "One moment, then try again."
            : "This view cannot save files. Open the page on claude.ai in a browser.";
    }
  }
  const a = el("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  return `${name}, ${mb}`;
};

/* ---------- start ---------- */
async function fetchAll(list) {
  let have = 0;
  const total = list.reduce((s, x) => s + x[1], 0),
    say = () =>
      ($("#wait").textContent =
        `Loading the skeleton, the muscles and an example, ${Math.min(99, Math.round((have / total) * 100))} %`);
  say();
  return Promise.all(
    list.map(async ([u]) => {
      const r = await fetch(u);
      if (!r.ok) throw new Error(u);
      if (!r.body) return r.json();
      const rd = r.body.getReader(),
        parts = [];
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        parts.push(value);
        have += value.length;
        say();
      }
      return JSON.parse(await new Blob(parts).text());
    }),
  );
}
/* only the picture: the settings and the time strip step aside */
function bare(on = !root.dataset.bare) {
  if (on) root.dataset.bare = "1";
  else delete root.dataset.bare;
  $("#bare").setAttribute("aria-pressed", !!on);
  $("#bare").setAttribute("aria-label", on ? "Show the settings" : "Only the picture");
  $("#bare").title = on ? "Show the settings (F)" : "Only the picture (F)";
}
function wire() {
  /* a phone has nothing to drop */
  if (finger.matches && $("#howFiles"))
    $("#howFiles").textContent =
      "Choose them all at once: the model (.osim) and what you have from the same trial. They stay on this device.";
  document.querySelectorAll("[role=tab]").forEach((b, i, all) => {
    b.onclick = () => setMode(b.dataset.m);
    if (!READER) {
      b.setAttribute("aria-description", LINES[b.dataset.m].join(" "));
      b.onpointerenter = (e) => e.pointerType === "mouse" && pitch(b.dataset.m);
      b.onpointerleave = () => pitch();
      b.onfocus = () => b.matches(":focus-visible") && pitch(b.dataset.m);
      b.onblur = () => pitch();
    }
    b.onkeydown = (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: all.length - 1 - i }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = all[(i + d + all.length) % all.length];
      n.focus();
      n.click();
    };
  });
  if (READER) return more();
  $("#files").onclick = () => openBox($("#dFiles"));
  if ($("#about")) $("#about").onclick = () => openBox($("#dAbout"));
  /* the ways between the tool and the text under it take the focus along, so that the keys act where the eye is */
  for (const a of document.querySelectorAll('a[href="#more"]'))
    a.addEventListener("click", () => setTimeout(() => $("#hMore") && $("#hMore").focus({ preventScroll: true }), 0));
  const up = document.querySelector('#more a[href="#"]');
  if (up)
    up.addEventListener("click", (e) => {
      e.preventDefault();
      scrollTo(0, 0);
      sheet.focus({ preventScroll: true });
    });
  /* where there is no keyboard, the keys come last in the text about the page */
  if (finger.matches) {
    const k = [...$("#dAbout").querySelectorAll("h3")].find((h) => h.textContent.trim() === "Keys");
    if (k && k.nextElementSibling) {
      const p = k.nextElementSibling;
      $("#lic").before(k, p);
    }
  }
  $("#save").onclick = () => D && saving();
  $("#undo").onclick = undo;
  $("#redo").onclick = redo;
  $("#bare").onclick = () => bare();
  $("#only button").onclick = () => {
    S.only = [];
    hush();
    playing || redraw();
    sync();
  };
  addEventListener("keydown", (e) => {
    const typing = /textarea/i.test(e.target.tagName) || (e.target.tagName === "INPUT" && e.target.type !== "range");
    if (typing || document.querySelector("dialog[open]") || away()) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === "z" || k === "y")) {
      const back = k === "z" && !e.shiftKey;
      if (!(back ? past : next).length) return;
      e.preventDefault();
      back ? undo() : redo();
    } else if (k === "f" && !e.ctrlKey && !e.metaKey && !e.altKey) bare();
    else if (e.key === "Escape" && root.dataset.bare && card.hidden) bare(false);
  });
  $("#pickFiles").onclick = () => $("#input").click();
  $("#pickFolder").onclick = () => $("#folder").click();
  for (const i of ["#input", "#folder"])
    $(i).onchange = async (e) => {
      const l = [...e.target.files];
      e.target.value = "";
      await take(l);
    };
  for (const box of document.querySelectorAll("[data-tries]"))
    box.append(
      ...Object.keys(TRIES).map((k) =>
        el("button", { type: "button", class: "try", "data-k": k, text: TRIES[k].name, onclick: () => tryOut(k) }),
      ),
    );
  $("#lic").ontoggle = async () => {
    if ($("#lictext").textContent) return;
    const r = await fetch("licences.txt").catch(() => null);
    $("#lictext").textContent = r && r.ok ? await r.text() : "The notes could not be loaded.";
  };
  more();
  document.querySelectorAll("dialog").forEach((d) => {
    d.addEventListener("click", (e) => {
      if (e.target === d && !d.classList.contains("busy")) d.close();
    });
    d.addEventListener("cancel", (e) => {
      if (d.classList.contains("busy")) {
        e.preventDefault();
        stopSave = true;
      }
    });
    d.querySelectorAll("[data-close]").forEach((b) => (b.onclick = () => d.close()));
  });
  let over = 0;
  addEventListener("dragenter", (e) => {
    if ([...e.dataTransfer.types].includes("Files")) {
      over++;
      document.body.classList.add("drop");
    }
  });
  addEventListener("dragleave", () => {
    if (--over <= 0) {
      over = 0;
      document.body.classList.remove("drop");
    }
  });
  addEventListener("dragover", (e) => e.preventDefault());
  addEventListener("drop", async (e) => {
    e.preventDefault();
    over = 0;
    document.body.classList.remove("drop");
    if (lib) await take(await dropped(e.dataTransfer));
  });
}
function more() {
  grips();
  turn();
  let rs = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(rs);
    rs = requestAnimationFrame(() => {
      if (D && !opening) {
        reelKey = "";
        playing || redraw();
      }
    });
  });
  ro.observe($("#desk"));
  ro.observe(track);
  /* a phone is turned: the proportions that were set for the other way of holding it would leave a small picture. What the
     person chose under Proportions stays */
  small.addEventListener("change", () => {
    if (!D || READER) return;
    /* the arrangement of the poses that is in force; it is spaced again for the new proportions */
    const k = D.motion && !S.plate.ownGap ? arrSeen : null;
    if (!S.plate.ratioMine) S.plate.ratio = small.matches ? 4 / 3 : 16 / 9;
    if (!S.film.ratioMine) S.film.ratio = small.matches ? 4 / 5 : 16 / 9;
    hush();
    if (k && !S.plate.ratioMine) arrange(k);
    else {
      build();
      redraw();
    }
    /* what the page sets by itself is no step to take back */
    clearTimeout(settling);
    here = now1();
    steps();
  });
}
/* the text of a file. Notepad and PowerShell on Windows write two bytes for every letter (UTF-16), with a mark in front */
async function textOf(f) {
  const b = new Uint8Array(await f.arrayBuffer()),
    enc = b[0] === 0xff && b[1] === 0xfe ? "utf-16le" : b[0] === 0xfe && b[1] === 0xff ? "utf-16be" : "utf-8";
  return new TextDecoder(enc).decode(b);
}
/* shows one of the examples; the kind of picture and the look stay as they are */
let asked = "";
async function tryOut(k) {
  const x = TRIES[k];
  asked = k;
  waiting = null;
  $("#dFiles").close();
  if (!x.data) {
    $("#span").textContent = `Loading: ${x.title.toLowerCase()}`;
    $("#part").hidden = true;
    try {
      const r = await fetch(x.file);
      if (!r.ok) throw new Error(x.file);
      x.data = await r.json();
    } catch (e) {
      console.error(e);
      strip();
      return brief("The example could not be loaded. Check the connection and try again.", "Close");
    }
    if (asked !== k) return;
  }
  await bonesFor(x.data);
  if (asked !== k) return;
  const was = playing;
  play(false);
  const N = new Doc(lib);
  N.example = k;
  N.emgSide = "r";
  N.load(ready(x.data));
  show(N);
  if (was) play(true);
}
async function start(saved) {
  if (READER) S = { ...S, ...READER.S };
  wire();
  dress();
  try {
    const f = [
      ["Arimo", "arimo", 400],
      ["Arimo", "arimo", 700],
      ["Archivo Plate", "archivo", 500],
      ["Archivo Plate", "archivo", 700],
    ].map(([n, u, w]) =>
      new FontFace(n, `url(${READER ? READER.asset(`fonts/${u}-${w}.woff2`) : `fonts/${u}-${w}.woff2`})`, {
        weight: String(w),
      })
        .load()
        .then((x) => document.fonts.add(x)),
    );
    const [b, x, i, mu] = READER
      ? [READER.bones, { files: READER.files }, { groups: {}, alias: {} }, READER.atlas]
      : await fetchAll([
          ["data/bones.json", 1481846],
          [TRIES[FIRST].file, TRIES[FIRST].bytes],
          ["data/bones-index.json", 3178],
          ["data/muscles.json", 566000],
        ]);
    await Promise.all(f);
    lib = new Bones(b, i, async (g) => {
      const r = await fetch(`data/bones-${g}.json`);
      if (!r.ok) throw new Error(g);
      return r.json();
    });
    lib.atlas = mu || null;
    if (READER) example = x;
    else {
      example = TRIES[FIRST].data = x;
      await bonesFor(x);
    }
  } catch (e) {
    console.error(e);
    $("#wait").textContent = "The page could not load its files. Check the connection and load it again.";
    return;
  }
  try {
    press = new Press({ shadow: small.matches ? 1536 : 2048, keep: small.matches ? 26 : 40 });
    gauge();
  } catch (e) {
    console.error(e);
    document.body.classList.add("no3d");
    $("#wait").textContent =
      "This browser cannot draw in 3D here (WebGL 2 is off or missing). Try a current Chrome, Edge, Firefox or Safari.";
    return;
  }
  press.st.cv.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    $("#wait").textContent = "The graphics card stopped. Load the page again.";
    document.body.classList.add("wait");
  });
  const N = new Doc(lib);
  N.example = READER ? READER.example : FIRST;
  N.emgSide = READER ? READER.side : "r";
  if (READER) N.told = READER.told;
  N.load(READER ? example.files : ready(example));
  if (READER) {
    N.said = READER.part;
    N.mf = READER.most;
  }
  /* a saved page opens with the moment and the view that were saved; a film begins at its start */
  show(
    N,
    READER ? { S: READER.S, t: READER.S.mode === "solid" ? READER.t : undefined } : saved && saved.S ? { S: saved.S } : null,
  );
  window.kinefigure = {
    get D() {
      return D;
    },
    get S() {
      return S;
    },
    get press() {
      return press;
    },
    get lay() {
      return lay;
    },
    redraw,
    nameUp,
    setMode,
    play,
    run,
    take,
    caption,
    make,
    opts,
    time: () => time,
    L,
    shot: (k, n) => {
      const o = forFile();
      return out.pixels(press, D, o, L(), nameUp(make(o), o), k, n);
    },
    who: () => seen,
    glide,
    ask,
    undo,
    TINTS,
    DETAIL,
    scale,
    set(o) {
      Object.assign(S, o);
      build();
      redraw();
    },
    LOOKS,
    O,
    /* the moment that the film shows */
    go(t) {
      time = Math.max(D.range[0], Math.min(D.range[1], t));
      redraw();
    },
    get quiet() {
      return !raf && !dirty && !opening && !press.busy;
    },
  };
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ S }));
if (hot && hot.ready) hot.ready((d) => start(d || {}));
else start((hot && hot.data) || {});

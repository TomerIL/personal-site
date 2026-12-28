/* The data behind a picture: a model, a motion, and what else was dropped onto the page. */
import { readModel, xp, mv, mm, tr, dist, add, mulS, LOCK } from "./osim.js";
import { Body } from "./body.js";
import * as F from "./files.js";
import { sideOf, base, signal } from "./names.js";
import { holds, notMotion, curve, below, fromTool } from "./kinds.js";
import { fmt } from "./marks.js";
import { parts, pace, called, guessed } from "./parts.js";
/* Can the joint columns of a table be angles? None goes beyond two full turns, and at least one changes by more than 0.05 rad.
   Both limits are choices of this page; they keep a table of actuator values from being taken for a motion. */
const canBeAngles = (T, m, M) => {
  let moves = false;
  for (const k in m) {
    if (!M.coords[k].rot) continue;
    const f = T.deg ? Math.PI / 180 : 1;
    let lo = Infinity,
      hi = -Infinity;
    for (const v of T.c[m[k]]) {
      if (!isFinite(v)) continue;
      if (v * f < lo) lo = v * f;
      if (v * f > hi) hi = v * f;
    }
    if (lo < -4 * Math.PI || hi > 4 * Math.PI) return false;
    if (hi - lo > 0.05) moves = true;
  }
  return moves;
};
export class Doc {
  constructor(lib) {
    this.lib = lib;
    this.own = new Map();
    this.files = [];
    this.reset();
  }
  reset() {
    this.model = this.body = this.motion = this.force = this.act = this.mforce = this.moment = this.loads = null;
    this.extra = [];
    this.log = [];
    this.cache = new Map();
  }
  /* the person says that the angles of a table are degrees, or radians, against what the file says */
  readAs(name, deg) {
    const x = (this.tables || []).find((a) => a.n === name);
    if (!x) return false;
    x.T.deg = deg;
    x.T.why = "you";
    return this.load([]);
  }
  /* files: [{name,text|buffer}] ; they are sorted out by what is inside, not by their names */
  load(files) {
    const say = (ok, t, act) => this.log.push(act ? { ok, t, act } : { ok, t }),
      tables = [];
    this.log = [];
    for (const f of files) {
      if (f.mesh) {
        this.own.set(f.name.toLowerCase(), f.mesh);
        continue;
      }
      let k;
      try {
        k = F.what(f.name, f.text);
      } catch {
        k = "other";
      }
      try {
        if (k === "model") {
          this.model = readModel(f.text);
          this.modelText = f.text;
          this.modelFile = f.name;
        } else if (k === "table") tables.push({ n: f.name, T: F.table(f.text, f.name) });
        else if (k === "loads") this.loads = { n: f.name, list: F.loadsOf(f.text) };
        else if (k === "markers") this.markers = { n: f.name, ...F.trc(f.text) };
        else say(false, f.name + " is not a file I can use.");
      } catch (e) {
        say(false, f.name + ": " + e.message);
      }
    }
    if (!this.model) {
      say(false, "There is no model yet. Add an .osim file.");
      return false;
    }
    const M = this.model,
      motion = ({ n, T }) =>
        Object.keys(F.motionOf(T, M)).length > ((F.musclesOf(T, M) || {}).count || 0) && !notMotion(n, T.title),
      next = tables.find(motion);
    /* another motion for the same model is another recording: the files of the one before do not belong to it */
    if (next && this.motion && next.n !== this.motion.n) {
      const old = (this.tables || []).filter((a) => !tables.some((b) => b.n === a.n));
      this.tables = [];
      if (!files.some((f) => f.text && F.what(f.name, f.text) === "loads")) this.loads = null;
      if (this.markers && !files.some((f) => f.name === this.markers.n)) this.markers = null;
      if (old.length) say(true, "A new motion. The files of the recording before it were put away.");
    }
    this.tables = [...(this.tables || []).filter((a) => !tables.some((b) => b.n === a.n)), ...tables];
    this.motion = this.force = this.act = this.mforce = this.moment = this.emg = null;
    this.kinds = {};
    /* what other parts of the program have worked out for the files before */
    this.sided = this.evs = this.paced = this.realm = null;
    /* a new number, so that no drawing of the old files is used again */
    this.uid = 0;
    this.extra = [];
    this.mf = 0;
    this.mid = this.lit = this.free6 = null;
    this.forceToo = [];
    const inStates = [],
      free = Object.values(M.coords).filter((c) => !c.locked && !M.couplers.some((x) => x.d === c.n)).length;
    for (const { n, T } of this.tables) {
      /* EMG in the name or title means a measurement, unless the rest says that a model made the numbers: the name of an
         OpenSim analysis, EMG-driven or EMG-informed results, forces, solutions, states, controls, columns called activation */
      const word = n.replace(/\.[^.]*$/, "") + " " + T.title;
      if (
        /emg|electromyo/i.test(word) &&
        !fromTool(n) &&
        !/emg[_ .-]?(driven|informed|assisted|based|constrained)|forces?(?![a-z])|solution|states|controls|activations?|excitations?/i.test(
          word,
        ) &&
        !T.names.some((c) => /[/.](activation|excitation)$/i.test(c))
      ) {
        const e = emgOf(T, M);
        if (e) {
          this.emg = { n, T, ...e };
          continue;
        }
      }
      const m = F.motionOf(T, M),
        k = Object.keys(m).length,
        mu = F.musclesOf(T, M),
        fo = F.forcesOf(T),
        mo = T.names.filter((c) => /_(moment|force)$/.test(c) && M.coords[c.replace(/_(moment|force)$/, "")]);
      if (mu)
        /* a column without a single number is a muscle without a value */
        for (const x in mu.map) if (!T.c[mu.map[x]].some((v) => isFinite(v))) delete mu.map[x];
      /* a table with more columns for muscles than for joints holds values of muscles. So does one whose columns are called
         activation, even if the model has more joints than muscles; such a table may hold the motion as well */
      const musc = !!mu && (mu.count >= k || mu.named),
        only = !!mu && mu.count >= k;
      /* a states file holds the motion as well as the muscles: coordinates, their speeds, activations */
      const both = !!mu && mu.count >= k && k >= Math.max(1, free / 2),
        states =
          both &&
          (/states/i.test(n + " " + T.title) ||
            T.names.some((c) => /\/speed$/.test(c) || (/_u$/.test(c) && M.coords[c.slice(0, -2)])));
      if (states) inStates.push({ n, T, map: m });
      if (musc) {
        const h = !Object.keys(mu.map).length
          ? { k: "", words: "value", about: "", say: "no numbers for the muscles, only empty cells (nan)" }
          : (this.told && this.told[n]) || holds(n, T, mu.map);
        this.kinds[n] = h;
        /* Some programs write joint angles and activations into one table under plain names (PredSim does). Such a table moves
           the body if no other file holds the motion, and only if its joint columns can be angles (canBeAngles) */
        if (both && !states && h.k === "activation" && canBeAngles(T, m, M)) inStates.push({ n, T, map: m, mixed: true });
        const slot = { activation: "act", force: "mforce" }[h.k];
        if (!slot) {
          if (only) {
            this.extra.push({ n, T, holds: h });
            continue;
          }
        } else {
          /* of two such files the one that came last colours the muscles, but a part of the force never replaces the whole force. The
             other one stays as curves */
          const it = { n, raw: T, ...mu, kind: h.k, holds: h, max: h.per ? h.hi / 100 : h.hi, T: h.per ? percent(T, mu) : T },
            was = this[slot],
            win = !was || (h.rank || 0) >= (was.holds.rank || 0) ? it : was,
            out = win === it ? was : it;
          this[slot] = win;
          if (out) this.extra.push({ n: out.n, T: out.raw, holds: out.holds, slot });
        }
        if (only) continue;
      }
      if (mo.length > 2) this.moment = { n, T, names: mo };
      else if (fo.length) {
        /* one file with forces is used; a second one is named in the notes */
        if (this.force) this.forceToo.push(this.force.n);
        this.force = { n, T, list: fo };
      }
      /* the same table may hold the motion beside forces or activations */
      if (k && mo.length <= 2 && (!fo.length || k >= Math.max(1, free / 2))) {
        const h = notMotion(n, T.title, T.deg);
        if (h) this.extra.push({ n, T, holds: h, joints: true });
        else if (!this.motion || k > Object.keys(this.motion.map).length) {
          if (this.motion) this.extra.push({ n: this.motion.n, T: this.motion.T, twin: n });
          this.motion = { n, T, map: m };
        } else this.extra.push({ n, T, twin: this.motion.n });
      } else if (!k && !fo.length && mo.length <= 2 && !musc) this.extra.push({ n, T });
    }
    /* of several such files the one with the most rows moves the body; a states file comes before a table of mixed results */
    if (!this.motion && inStates.length) {
      const pool = inStates.some((x) => !x.mixed) ? inStates.filter((x) => !x.mixed) : inStates;
      this.motion = pool.reduce((a, b) => (b.T.n > a.T.n ? b : a));
    }
    /* a locked coordinate: the file is believed for the whole recording or not at all, so that nothing jumps where its values
       cross the limit */
    if (this.motion) {
      const m = this.motion;
      m.shut = new Set(
        Object.values(M.coords)
          .filter(
            (c) =>
              c.locked &&
              c.n in m.map &&
              m.T.c[m.map[c.n]].some((v) => Math.abs((m.T.deg && c.rot ? (v * Math.PI) / 180 : v) - c.v) > LOCK),
          )
          .map((c) => c.n),
      );
    }
    /* files that hold the same as the one that colours the muscles */
    for (const x of this.extra) if (x.slot) x.same = (x.holds.words || "") === (this[x.slot].holds.words || "");
    this.body = new Body(M, this.lib, this.own);
    this.body.dressUp(this.lib && this.lib.atlas);
    this.cache = new Map();
    this.study();
    this.report(say);
    return true;
  }
  study() {
    const M = this.model,
      m = this.motion;
    this.t0 = m ? m.T.t[0] : 0;
    this.t1 = m ? m.T.t[m.T.n - 1] : 0;
    const B = this.body,
      root = M.joints[0] ? M.joints[0].b.body : "ground",
      N = 24,
      Q = [...Array(N)].map((_, i) => this.pose(this.t0 + ((this.t1 - this.t0) * i) / (N - 1)));
    this.root = root;
    const p0 = Q[0].B[root].p,
      p1 = Q[N - 1].B[root].p,
      d = [p1[0] - p0[0], p1[2] - p0[2]],
      l = Math.hypot(...d);
    /* a body that lies or hangs level is seen along its own length, from the feet to the head */
    /* where the vertical of the lab is not y, the axes of the bodies are named in the same way */
    const U = M.turn,
      axes = (P) => (U ? mm(P.B[root].R, tr(U)) : P.B[root].R);
    const flat = Q.map((P) => Math.abs(axes(P)[4])).sort((x, y) => x - y)[N >> 1] < 0.5;
    let f = [1, 0];
    if (l > 0.4 && !flat) f = [d[0] / l, d[1] / l];
    else {
      /* in place: where the body faces, in the middle over the whole recording and not only in its first row */
      const k = flat ? 1 : 0;
      let sx = 0,
        sz = 0;
      for (const P of Q) {
        const R = axes(P),
          h = Math.hypot(R[k], R[6 + k]);
        if (h > 0.3) {
          sx += R[k] / h;
          sz += R[6 + k] / h;
        }
      }
      const h = Math.hypot(sx, sz);
      if (h > 0.3 * N) f = [sx / h, sz / h];
    }
    this.az0 = (Math.atan2(-f[1], f[0]) * 180) / Math.PI;
    /* close to an axis of the lab, the axis itself counts */
    const near = Math.round(this.az0 / 90) * 90;
    if (Math.abs(this.az0 - near) < 14) this.az0 = near === -180 ? 180 : near;
    const a = (this.az0 * Math.PI) / 180;
    this.fwd = [Math.cos(a), 0, -Math.sin(a)];
    const low = Math.min(...Q.map((P) => P.lo[1]));
    /* models without feet do not stand on the floor of the lab */
    const feet = (this.stands = Object.keys(M.bodies).some((b) => /calcn|foot|toe|(^|_)(pes|hoof|paw)(_|$)/i.test(b)));
    this.floor = !feet || Math.abs(low) > 0.06 ? low : 0;
    this.tall = Math.max(...Q.map((P) => P.hi[1])) - this.floor;
    this.way = l;
    this.lies = flat;
    this.span(Q);
    /* arms that never move while the body does were not recorded. They are hidden at first, because a stiff arm looks like a
       result. Legs, a fixed wrist and a neck always stay. */
    this.still = new Set();
    if (m) {
      const turn = (n) => {
          const c = m.map[n];
          if (!c || !M.coords[n].turns) return 0;
          let a = Infinity,
            b = -Infinity;
          for (const v of m.T.c[c]) {
            if (v < a) a = v;
            if (v > b) b = v;
          }
          return (b - a) * (m.T.deg && M.coords[n].rot ? 1 : 180 / Math.PI);
        },
        sub = (J) => [J, ...M.joints.filter((K) => K.a.body === J.b.body).flatMap(sub)];
      if (Object.keys(m.map).some((n) => turn(n) > 10))
        for (const J of M.joints.slice(1)) {
          const s = sub(J);
          if (/humer|upper_?arm/i.test(J.b.body) && s.length > 1 && s.every((K) => K.q.every((n) => turn(n) < 1)))
            s.forEach((K) => this.still.add(K.b.body));
        }
    }
    this.assign();
    const p = parts(this);
    this.steps = { on: p.on, hits: p.hits };
    this.track = p.track || null;
    this.parts = p.list;
    this.best = p.best;
    /* if the values of the muscles cover only some of the parts, one of those is shown first */
    const A = this.act || this.mforce,
      has = (q) => q && A.T.t[0] <= q.a + 0.02 && A.T.t[A.T.n - 1] >= q.b - 0.02;
    if (A && !has(p.list[p.best])) this.best = Math.max(p.list.findIndex(has), -1);
    if (this.best < 0) this.best = p.best;
    this.calm = !!p.calm;
    this.take(this.best);
  }
  /* which body each force acts on: from the ExternalLoads file, else from the names of the columns, else from its place.
     Only a force at a foot says that the foot is on the ground. */
  assign() {
    if (!this.force) return;
    const T = this.force.T,
      FOOT = /calcn|foot|feet|toe|heel|talus|(^|_)(pes|hoof|paw)(_|$)/i,
      B = this.model.bodies;
    for (const f of this.force.list) {
      /* an entry that names no columns for a force (it may hold a torque only) belongs to none of them */
      const l = this.loads && this.loads.list.find((x) => x.v && (f.v[0].replace(/x$/i, "") === x.v || f.name.startsWith(x.v)));
      f.body = l && B[l.body] ? l.body : "";
      f.inV = l && B[l.inV] && l.inV !== "ground" ? l.inV : "";
      f.inP = l && B[l.inP] && l.inP !== "ground" ? l.inP : "";
      if (f.body) {
        f.side = sideOf("_" + f.body) || sideOf(f.body) || f.side;
        f.foot = FOOT.test(f.body);
        continue;
      }
      if (FOOT.test(f.name) || /ground|grf|plate/i.test(f.name)) f.foot = true;
      if (/hand|bar|seat|handle|pole|saddle|wrist|grip|pelvis|torso|head|chair|rope/i.test(f.name)) f.foot = false;
      if (f.foot === undefined || !/ground|foot|calcn|hand|seat/i.test(f.name)) {
        const y = [];
        for (let i = 0; i < T.n; i += Math.max(1, T.n >> 9))
          if (Math.hypot(...f.v.map((k) => T.c[k][i])) > 50) y.push(this.model.turn ? mv(this.model.turn, f.p.map((k) => T.c[k][i]))[1] : T.c[f.p[1]][i]);
        y.sort((a, b) => a - b);
        if (y.length) f.foot = Math.abs(y[y.length >> 1] - this.floor) < 0.1;
      }
    }
  }
  /* shows one of the found parts, or the whole file (-1) */
  take(i) {
    const p = this.parts[i];
    this.part = p ? i : -1;
    this.range = p ? [p.a, p.b] : [this.t0, this.t1];
  }
  /* how the movement is spread over the shown time */
  pace() {
    const k = this.range.join();
    if (!this.track) return null;
    if (!this.paced || this.paced.k !== k || this.paced.of !== this.track)
      this.paced = { k, of: this.track, ...pace(this.track, ...this.range) };
    return this.paced;
  }
  /* true if a table says nothing for some of the time from a to b (one frame less at each end does not count) */
  misses(T, a = this.t0, b = this.t1) {
    const d = T.n > 1 ? (1.01 * (T.t[T.n - 1] - T.t[0])) / (T.n - 1) + 1e-6 : 1e-6;
    return T.t[0] - d > a || T.t[T.n - 1] + d < b;
  }
  /* the found part that has this start and end */
  partAt(a, b) {
    return this.parts.findIndex((p) => Math.abs(p.a - a) < 2e-3 && Math.abs(p.b - b) < 2e-3);
  }
  get now() {
    const p = this.parts[this.part];
    return this.said || (p ? { ...p, i: this.part + 1, n: this.parts.length } : null);
  }
  report(say) {
    /* which muscles of the model a table does not hold: the first three by name, so that nobody has to search for them */
    const lost = (map) => {
      const l = this.model.muscles.filter((m) => !(m.n in map)).map((m) => m.n);
      return l.length ? ` (not in the file: ${l.slice(0, 3).join(", ")}${l.length > 3 ? ` and ${l.length - 3} more` : ""})` : "";
    };
    const M = this.model,
      B = this.body,
      s = (n, a, b) => n + " " + (n === 1 ? a : b);
    say(
      true,
      `Model: ${M.name}, ${s(Object.keys(M.bodies).length - 1, "body", "bodies")}, ${s(M.muscles.length, "muscle", "muscles")}` +
        (M.mass ? `, ${M.mass < 1 ? +(M.mass * 1000).toPrecision(3) + " g" : M.mass.toFixed(1) + " kg"}` : ""),
    );
    if (this.motion) {
      const m = this.motion,
        k = Object.keys(m.map).length;
      say(
        true,
        `Motion: ${m.n}, ${(this.t1 - this.t0).toFixed(2)} s, ${s(m.T.n, "frame", "frames")}${Object.keys(m.map).some((k) => M.coords[k].rot) ? ", angles in " + (m.T.deg ? "degrees" : "radians") : ""}${
          m.T.why === "you"
            ? ", as you chose"
            : m.T.why === "old"
              ? " (a .mot file without a version line; OpenSim reads those as degrees)"
              : m.T.why === "none"
                ? " (the file does not say; OpenSim then reads radians)"
                : ""
        }`,
      );
      if (m.mixed)
        say(
          true,
          `${m.n} holds joint angles and activations in one table. Its joint columns move the body, because no other file holds the motion`,
        );
      const need = Object.values(M.coords)
        .filter((c) => !c.locked && !M.couplers.some((x) => x.d === c.n) && !(c.n in m.map))
        .map((c) => c.n);
      if (need.length)
        say(
          false,
          `Not in the motion file, so the model's own values are used: ${need.slice(0, 6).join(", ")}${need.length > 6 ? " and " + (need.length - 6) + " more" : ""}`,
        );
      /* what the model and the file do not agree on */
      const list = (l) => l.slice(0, 4).join(", ") + (l.length > 4 ? " and " + (l.length - 4) + " more" : ""),
        asRad = (c, v) => (m.T.deg && c.rot ? (v * Math.PI) / 180 : v),
        fixed = [...(m.shut || [])];
      if (fixed.length)
        say(
          false,
          `Locked in the model: ${list(fixed)}. The file holds other values for ${fixed.length === 1 ? "it" : "them"}; the model's value is used, as in OpenSim.`,
        );
      const holes = Object.keys(m.map).filter((n) => m.T.c[m.map[n]].some((v) => !isFinite(v)));
      if (holes.length)
        say(
          false,
          `Empty cells (nan) in the motion file for ${list(holes)}. In those rows the model's own value is used for ${holes.length === 1 ? "this coordinate" : "these coordinates"}.`,
        );
      {
        /* a stretch without rows: the poses in it lie on a straight line between its two ends */
        const t = m.T.t,
          d = Array.from({ length: Math.max(0, t.length - 1) }, (_, i) => t[i + 1] - t[i]),
          mid = d.slice().sort((a, b) => a - b)[d.length >> 1] || 0,
          i = d.findIndex((x) => x > Math.max(0.1, 8 * mid));
        if (i >= 0)
          say(
            false,
            `The motion file has no rows between ${t[i].toFixed(2)} and ${t[i + 1].toFixed(2)} s. The poses in between are filled in on a straight line, which nobody measured.`,
          );
      }
      /* degrees or radians: only joints with a range in the model can tell. A wheel may turn through any angle */
      let big = 0;
      const round = [];
      for (const n in m.map) {
        const c = M.coords[n];
        if (!c.rot || !(c.range[1] - c.range[0] < 4 * Math.PI)) continue;
        let hi = 0;
        for (const v of m.T.c[m.map[n]]) if (isFinite(v)) hi = Math.max(hi, Math.abs(v));
        big = Math.max(big, hi);
        if (hi > 7) round.push(c);
      }
      /* one joint alone that the model does not hold in its range may be a wheel or a pendulum that goes round */
      const spin = round.length === 1 && !round[0].clamped;
      if (!m.T.deg && big > 7)
        say(
          false,
          (m.T.why === "none"
            ? "The motion file does not say degrees or radians, so it is read as radians, as OpenSim does. "
            : "The motion file says radians. ") +
            (spin
              ? `${round[0].n} goes up to ${+big.toPrecision(3)}, more than one full turn. If this joint does not spin, the numbers are degrees.`
              : `${round.length} of its angles go beyond 7, more than one full turn: the numbers look like degrees.`),
          { label: "Read them as degrees", name: m.n, deg: true },
        );
      /* a file that says degrees itself is believed, however small its angles are */
      if (m.T.deg && big < 3.3 && big > 0 && m.T.why === "old")
        say(
          false,
          "This .mot file has no version line, so it is read as degrees, as OpenSim does. All its angles are below 3.3: if they are radians, choose so.",
          { label: "Read them as radians", name: m.n, deg: false },
        );
    } else
      say(false, "No motion yet: the model stands in its default pose. Add a motion (.mot or .sto) from inverse kinematics.");
    if (this.still.size)
      say(
        false,
        `No movement was recorded for ${[...this.still]
          .filter((b) => !/radius|ulna/.test(b))
          .slice(0, 4)
          .join(", ")}: these parts are hidden. You can show them under Body.`,
      );
    /* what was found in the movement, and what is shown first */
    if (this.motion) {
      const p = this.now,
        n = this.parts.length;
      if (p && p.kind === "gait") {
        say(true, `${s(n, "gait cycle", "gait cycles")} found${n > 1 ? `, number ${p.i} is shown` : ""}`);
        if (guessed(p))
          say(
            false,
            `No force was measured for the landing at the ${guessed(p)} of the shown cycle. ${guessed(p).includes(" and ") ? "These moments are" : "This moment is"} estimated from the place of the foot.`,
          );
      } else if (p && p.kind === "rep") say(true, `${n} ${called(p).thing}s found, number ${p.i} is shown`);
      else if (p) say(true, `One movement found, from ${p.a.toFixed(2)} to ${p.b.toFixed(2)} s`);
      else
        say(
          true,
          this.calm
            ? "Hardly any change in the joint angles: the whole file is shown"
            : "No complete cycle or repetition was found, and the body is moving in at least nine tenths of the file: the whole file is shown",
        );
    }
    if (this.force) {
      const l = this.force.list,
        feet = l.filter((f) => f.foot).length,
        rest = l.filter((f) => !f.foot).map((f) => f.body || f.name.replace(/_?v?x$/i, ""));
      say(
        true,
        `Force: ${this.force.n}` +
          (feet ? `, ${s(feet, "foot or plate", "feet or plates")}` : "") +
          (rest.length ? `${feet ? ", and on" : ", on"} ${rest.join(", ")}` : "") +
          (this.loads ? "" : ". No ExternalLoads .xml: forces and points are taken as written in the axes of the lab"),
      );
      const T = this.force.T;
      for (const n of this.forceToo) say(false, `${n} holds forces too. Only one file with forces is used: ${this.force.n}.`);
      {
        /* forces that would not be drawn at all */
        let most = 0,
          far = 0;
        for (const f of l)
          for (let i = 0; i < T.n; i++) {
            const F0 = Math.hypot(...f.v.map((k) => T.c[k][i]));
            if (F0 > most) most = F0;
            if (F0 > 20) far = Math.max(far, ...f.p.map((k) => Math.abs(T.c[k][i])));
          }
        if (most <= 20)
          say(
            false,
            `The largest force in ${this.force.n} is ${+most.toPrecision(3)}. Forces of 20 N or less are not drawn. If the file holds body weights, it needs newtons.`,
          );
        else if (far >= 100 && !l.some((f) => f.inP))
          say(
            false,
            `The points of application in ${this.force.n} lie up to ${Math.round(far)} from the origin, which looks like millimetres. This page needs metres; forces that far away are not drawn.`,
          );
      }
      if (this.motion && (T.t[0] > this.t1 || T.t[T.n - 1] < this.t0))
        say(false, "The force file and the motion file do not cover the same time.");
      else if (this.motion && this.misses(T))
        say(
          false,
          `The file with the ground reaction force covers ${T.t[0].toFixed(2)} to ${T.t[T.n - 1].toFixed(2)} s, the movement ${this.t0.toFixed(2)} to ${this.t1.toFixed(2)} s. At other times no force is drawn.`,
        );
      if (this.loads && !l.some((f) => f.body))
        say(false, `${this.loads.n} names other columns than the force file, so I went by the names of the columns.`);
      /* a point of application far from every foot, while the force is large: the files do not fit together there (a force
         file that repeats one step while the body walks on, or another origin). Half a metre is a choice of this page */
      const footy = Object.keys(M.bodies).filter((b) => /calcn|foot|toes|heel|talus|(^|_)(pes|hoof|paw)(_|$)/i.test(b));
      if (this.motion && footy.length) {
        const a = Math.max(this.t0, T.t[0]),
          b = Math.min(this.t1, T.t[T.n - 1]),
          least = Math.max(20, 0.2 * 9.81 * (M.mass || 0));
        let far = 0,
          n = 0,
          from = Infinity,
          to = -Infinity;
        /* and a force that the loads file puts on one foot while its point lies under the other one */
        const mirror = (x) => x.replace(/_([rl])$/i, (_, c) => "_" + (c.toLowerCase() === "r" ? "l" : "r")),
          odd = l.map(() => [0, 0]);
        for (let i = 0; i <= 80 && b > a; i++) {
          const t = a + ((b - a) * i) / 80,
            P = this.pose(t, true);
          for (const v of this.forcesAt(t)) {
            if (!v.foot || Math.hypot(...v.F) < least) continue;
            const g = l[v.k],
              o = g.body && mirror(g.body);
            if (o && o !== g.body && P.B[g.body] && P.B[o]) {
              odd[v.k][0]++;
              if (dist(P.B[o].p, v.P) + 0.15 < dist(P.B[g.body].p, v.P)) odd[v.k][1]++;
            }
            const d = Math.min(...footy.map((x) => dist(P.B[x].p, v.P)));
            if (d > 0.5) {
              n++;
              far = Math.max(far, d);
              from = Math.min(from, t);
              to = Math.max(to, t);
            }
          }
        }
        if (n >= 3)
          say(
            false,
            `Between ${from.toFixed(2)} and ${to.toFixed(2)} s the point of a force in ${this.force.n} lies up to ${far.toFixed(1)} m from the nearest foot. The force is drawn where the file puts it; check that force and motion belong together there.`,
          );
        const wrong = l.filter((g, k) => odd[k][0] >= 5 && odd[k][1] > odd[k][0] / 2);
        if (wrong.length && this.loads)
          say(
            false,
            `${this.loads.n} puts ${wrong.map((g) => g.name.replace(/_?v?x$/i, "") + " on " + g.body).join(", ")}, but the point of ${wrong.length === 1 ? "this force" : "these forces"} lies nearer to the foot of the other side most of the time. The page follows the file: left and right in curves and labels are those of the file.`,
          );
      }
    }
    if (this.act) {
      const k = Object.keys(this.act.map).length;
      say(
        k === M.muscles.length,
        `Muscle activation: ${this.act.n}, ${k} of ${M.muscles.length} muscles found${lost(this.act.map)}`,
      );
      const h = this.act.holds;
      if (h.per)
        say(
          false,
          `The activations go up to ${+h.hi.toPrecision(3)}. I read them as per cent of the highest possible activation.`,
        );
      else if (h.hi > 1.02)
        say(
          false,
          `The activations go up to ${h.hi.toFixed(2)}. The colours end at 1, so everything above has the colour of 1. If the numbers are per cent, write "per cent" into the file name.`,
        );
    }
    if (!this.motion && (this.act || this.mforce)) say(false, "The muscles get their colours when there is a motion.");
    if (this.mforce && this.mforce.max < 30 && this.mforce.max > 0)
      say(
        false,
        `The largest muscle force in ${this.mforce.n} is ${+this.mforce.max.toPrecision(2)}. I read the numbers as newtons. Check the unit.`,
      );
    const strong = Math.max(0, ...M.muscles.map((m) => m.F));
    if (this.mforce && strong > 0 && this.mforce.max > 5 * strong)
      say(
        false,
        `The muscle forces in ${this.mforce.n} go up to ${fmt(+this.mforce.max.toPrecision(2))} N, but the strongest muscle of the model has a maximum isometric force of ${fmt(Math.round(strong))} N. Check this file before you use the picture.`,
      );
    for (const x of [this.act, this.mforce])
      if (x && x.holds.guess)
        say(
          false,
          `Neither the name nor the title of ${x.n} says what it holds. I read it as ${x === this.act ? "activation, because all numbers lie between 0 and 1" : "muscle force in newtons, because its numbers go above 1"}.`,
        );
    for (const [x, what] of [
      [this.act, "activation"],
      [this.mforce, "muscle force"],
    ]) {
      if (!x || !this.motion) continue;
      const T = x.T;
      if (this.misses(T))
        say(
          false,
          `The file with the ${what} covers ${T.t[0].toFixed(2)} to ${T.t[T.n - 1].toFixed(2)} s, the movement ${this.t0.toFixed(2)} to ${this.t1.toFixed(2)} s. At other times the muscles have no value.`,
        );
      const gaps = Object.values(x.map).reduce((q, c) => q + T.c[c].reduce((p, v) => p + (isFinite(v) ? 0 : 1), 0), 0);
      if (gaps)
        say(
          false,
          `The file with the ${what} has ${s(gaps, "empty cell", "empty cells")} (nan). There the muscles have no value.`,
        );
    }
    /* what the model held back */
    const at = (l, say1) => l.slice(0, 3).map(say1).join(", ") + (l.length > 3 ? ` and ${l.length - 3} more` : ""),
      call = (kind, n) =>
        signal(kind, base(n))
          .t.replace(/, activation$/, "")
          .toLowerCase() + ({ r: " right", l: " left" }[sideOf(n)] || ""),
      [ends, full] = this.held(),
      pc = (x) => Math.round(100 * x) + " %";
    if (ends.length)
      say(
        false,
        "At the end of the range to which the model holds them (clamped), or beyond it: " +
          at(ends, ([n, x, e], i) => `${call("angle", n)} (${Math.round(e)}°, ${pc(x)}${i ? "" : " of the file"})`) +
          ".",
      );
    if (full.length)
      say(
        false,
        (this.over() ? "Reached an activation of 1 or more: " : "Reached an activation of 1, the limit of the model: ") +
          at(full, ([n, x], i) => `${call("activation", n)} (${pc(x)}${i ? "" : " of the file"})`) +
          ".",
      );
    if (this.mforce)
      say(
        true,
        `${(this.mforce.holds.words || "muscle force").replace(/^./, (c) => c.toUpperCase())}: ${this.mforce.n}, ${Object.keys(this.mforce.map).length} of ${M.muscles.length} muscles found${lost(this.mforce.map)}`,
      );
    const other = (x, what) => {
      const T = x.T;
      if (this.motion && this.misses(T))
        say(
          false,
          `The file with the ${what} covers ${T.t[0].toFixed(2)} to ${T.t[T.n - 1].toFixed(2)} s, the movement ${this.t0.toFixed(2)} to ${this.t1.toFixed(2)} s. At other times its curves are empty.`,
        );
    };
    if (this.moment) {
      say(true, `Joint moments: ${this.moment.n}`);
      other(this.moment, "joint moments");
    }
    if (this.emg) {
      say(true, `Measured EMG: ${this.emg.n}, ${new Set(Object.values(this.emg.map)).size} channels matched to muscles by name`);
      other(this.emg, "EMG");
      if (this.emg.both)
        say(
          false,
          `The EMG file holds channels of both legs. Those of the ${this.emg.side === "r" ? "right" : "left"} leg are used.`,
        );
      this.emgSide = this.emg.side || this.emgSide || "r";
      if (!this.emg.side)
        say(
          false,
          "The EMG file does not say which leg was measured. Choose it under Curves; now it is the " +
            (this.emgSide === "r" ? "right" : "left") +
            " leg.",
        );
    }
    if (this.markers)
      say(true, `Markers: ${this.markers.n}, ${this.markers.names.length} markers. You can show them under Extras.`);
    for (const x of this.extra)
      if (x.joints) say(null, `${x.n} holds ${x.holds.say} of the joints, not their angles. Its columns are under Curves.`);
      else if (x.twin)
        say(false, `${x.n} holds a motion too. ${this.motion.n} moves the body; the columns of the other file are under Curves.`);
      else if (x.slot) {
        const w = this[x.slot];
        say(
          x.same ? false : null,
          x.same
            ? `${x.n} holds ${x.slot === "act" ? "activations" : (x.holds.words || "muscle force").replace("force", "forces")} too. ${w.n} colours the muscles, because it came last; the columns of the other file are under Curves.`
            : `${x.n} holds ${(x.holds.words || "muscle force").replace("force", "forces")}. Its columns are under Curves; ${w.n} colours the muscles.`,
        );
      } else if (x.holds)
        say(
          x.holds.byName ? false : null,
          `${x.n} holds ${x.holds.say}. Its columns are under Curves; they do not colour the muscles.` +
            (x.holds.byName ? ' If it holds activations, let its name end with "activation".' : ""),
        );
      else if (x.T.deg || /pelvis_t[xyz]|_flexion|knee_angle/.test(x.T.names.join()))
        say(false, `${x.n} holds no joint of this model. It may belong to another model. Its columns are under Curves.`);
      else say(true, `Other table: ${x.n}, ${s(x.T.names.length, "column", "columns")}, under Curves`);
    /* what would change the picture and is not there */
    this.miss = [];
    if (this.motion) {
      if (!this.force) this.miss.push("ground forces");
      if (M.muscles.length && !this.act && !this.mforce) this.miss.push("muscle activation");
    }
    if (this.miss.length)
      say(
        null,
        `Not in these files: ${this.miss.join(" and ")}. The picture is drawn without ${this.miss.length > 1 || !this.force ? "them" : "it"}.`,
      );
    if (B.missing.length) {
      const u = [...new Set(B.missing)];
      say(
        false,
        `${s(u.length, "bone shape is", "bone shapes are")} not in my library (${u.slice(0, 3).join(", ")}${u.length > 3 ? ", ..." : ""}). Add the Geometry folder of your OpenSim installation.`,
      );
    }
    for (const n of M.notes) say(false, n[0].toUpperCase() + n.slice(1) + ".");
  }
  /* height and floor of what is shown, after parts were hidden or shown again */
  measure() {
    const N = 24;
    let lo = 1e9,
      hi = -1e9;
    const Q = [];
    for (let i = 0; i < N; i++) {
      const P = this.pose(this.t0 + ((this.t1 - this.t0) * i) / (N - 1));
      Q.push(P);
      lo = Math.min(lo, P.lo[1]);
      hi = Math.max(hi, P.hi[1]);
    }
    this.span(Q);
    this.tall = Math.max(0.05, hi - this.floor);
  }
  /* how much room one pose takes from front to back */
  span(Q) {
    const f = this.fwd,
      w = Q.map((P) => Math.abs(f[0]) * (P.hi[0] - P.lo[0]) + Math.abs(f[2]) * (P.hi[2] - P.lo[2])).sort((a, b) => a - b);
    this.wide = Math.max(0.05, w[w.length >> 1]);
  }
  pose(t, light) {
    const k = Math.round(t * 1e5);
    let P = this.cache.get(k);
    if (P) return P;
    const q = this.motion ? F.poseAt(this.motion.T, this.motion.map, this.model, t) : {};
    if (this.motion && this.motion.shut) for (const n of this.motion.shut) delete q[n];
    P = this.body.pose(q);
    P.t = t;
    if (!light) {
      this.cache.set(k, P);
      if (this.cache.size > 400) this.cache.delete(this.cache.keys().next().value);
    }
    return P;
  }
  /* centre of mass in one pose, or null for a model without masses */
  com(P) {
    let s = [0, 0, 0],
      m = 0;
    for (const k in this.model.bodies) {
      const b = this.model.bodies[k],
        X = P.B[k];
      if (!(b.mass > 0) || !X || k === "ground") continue;
      s = add(s, mulS(xp(X, b.com), b.mass));
      m += b.mass;
    }
    return m > 0 ? mulS(s, 1 / m) : null;
  }
  /* the place that the picture follows: the centre of mass of a model that stands on feet. A model without feet, such as an
     arm on a fixed shoulder, is followed by its first body, which often does not move at all */
  centre(P) {
    return (this.stands && this.com(P)) || P.B[this.root].p;
  }
  /* all curves on offer */
  signals() {
    const S = [],
      put = (kind, names, map = (n) => n) => {
        const seen = new Map();
        for (const n of names) {
          const b = base(n);
          if (!seen.has(b)) seen.set(b, { id: kind + ":" + b, kind, b, sides: {} });
          seen.get(b).sides[sideOf(n)] = map(n);
        }
        S.push(...seen.values());
      };
    if (this.force) {
      const where = new Map();
      this.force.list.forEach((f, i) => {
        const k = f.foot ? "" : base("_" + (f.body || f.name.replace(/_?v?x$/i, ""))).replace(/^_/, "");
        if (!where.has(k)) where.set(k, []);
        where.get(k).push([f.side || "p" + i, f]);
      });
      for (const [k, l] of [...where].sort((a, b) => a[0].length - b[0].length)) {
        /* several plates can act on the same foot (a walkway with many plates, each named in the loads file): their forces
           add up to the force on that foot, as they do in OpenSim */
        const by = new Map();
        for (const [sd, f] of l) by.has(sd) ? by.get(sd).all.push(f) : by.set(sd, { ...f, all: [f] });
        for (const a of ["y", "x", "z"])
          S.push({ id: "force" + (k ? "." + k : "") + ":" + a, kind: "force", b: a, on: k, sides: Object.fromEntries(by) });
      }
    }
    if (this.motion)
      put(
        "angle",
        Object.keys(this.motion.map).filter((n) => !this.model.couplers.some((c) => c.d === n)),
      );
    if (this.moment) put("moment", this.moment.names);
    if (this.act || this.mforce) S.push({ id: "score", kind: "score", b: "score", sides: {} });
    if (this.act) put("activation", Object.keys(this.act.map));
    if (this.mforce) put("mforce", Object.keys(this.mforce.map));
    this.extra.forEach((x, i) => {
      if (!x.holds)
        x.T.names.slice(0, 200).forEach((n) => S.push({ id: "x" + i + ":" + n, kind: "x", b: n, sides: { "": n }, T: x.T }));
      else {
        /* right and left belong together, as in the other curves. A moment arm for a joint of the right leg is zero for all left muscles */
        const at = sideOf(x.holds.about || ""),
          seen = new Map();
        for (const c of x.T.names) {
          const n = last(c),
            b = base(n),
            sd = sideOf(n);
          if (at && sd && sd !== at) continue;
          if (!seen.has(b)) seen.set(b, { id: "x" + i + ":" + b, kind: "x", b, sides: {}, own: {}, T: x.T, x });
          seen.get(b).sides[sd] = c;
          seen.get(b).own[sd] = n;
        }
        S.push(...[...seen.values()].slice(0, 200));
      }
    });
    const has = new Set([...this.model.muscles.map((m) => m.n), ...Object.keys(this.model.coords)]);
    for (const s of S) {
      const [sd, more] = Object.keys(s.sides),
        n = s.own ? s.own[sd] : s.sides[sd];
      const co = this.model.coords[String(n).replace(/_(moment|force)$/, "")];
      Object.assign(
        s,
        s.x
          ? curve(s.x, s.b, this.model.coords[n], this.model)
          : signal(
              s.kind,
              s.b,
              s.on,
              co && { kind: co.kind === "coupled" && co.shifts ? "trans" : co.kind, free: this.floats().has(co.n) },
            ),
      );
      if (s.kind === "mforce" && this.mforce.holds.words) s.t = s.t.replace(/force$/, this.mforce.holds.words);
      /* some models count knee flexion below zero; a moment above zero then extends the knee */
      if (
        /^(angle|moment)$/.test(s.kind) &&
        /^knee_(angle|flexion)(_moment)?$/.test(s.b) &&
        below(this.model.coords[n.replace(/_moment$/, "")])
      )
        s.t = s.kind === "angle" ? "Knee angle, flexion below zero" : "Knee extension moment";
      /* a curve of one side, although the model has two: its name says which one */
      if ((sd === "r" || sd === "l") && more === undefined && s.kind !== "force") {
        const other = [...has].some((x) => base(x) === base(n) && sideOf(x) && sideOf(x) !== sd);
        const add = (t) => (sd === "r" ? "Right " : "Left ") + t.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());
        if (other) {
          s.t = add(s.t);
          if (s.name) s.name = add(s.name);
        }
      }
    }
    return S;
  }
  /* the coordinates of a body that floats over the ground: a joint to the ground that can turn as well as shift. Inverse
     dynamics has no ground reaction for them to lean on, so their forces and moments are the residuals */
  floats() {
    if (this.free6) return this.free6;
    const M = this.model,
      q = new Set();
    for (const J of M.joints)
      if (
        J.a.body === "ground" &&
        J.q.some((n) => M.coords[n].kind === "rot") &&
        J.q.some((n) => M.coords[n].kind === "trans" || M.coords[n].shifts)
      )
        J.q.forEach((n) => q.add(n));
    return (this.free6 = q);
  }
  val(s, side, t) {
    const n = s.sides[side];
    if (n === undefined) return NaN;
    if (s.kind === "force") {
      /* upward, forward and sideways mean the same as in the picture: the force is first turned into the axes of the lab,
         then read along the direction in which the body moves or faces, and to the right of it */
      const T = this.force.T;
      if (t < T.t[0] - 0.004 || t > T.t[T.n - 1] + 0.004) return NaN;
      let v = [0, 0, 0];
      for (const g of n.all || [n]) {
        let u = g.v.map((k) => F.at(T, k, t));
        if (g.inV) u = mv(this.pose(t, true).B[g.inV].R, u);
        else if (this.model.turn) u = mv(this.model.turn, u);
        v = add(v, u);
      }
      const f = this.fwd || [1, 0, 0];
      return s.b === "y" ? v[1] : s.b === "x" ? v[0] * f[0] + v[2] * f[2] : v[0] * -f[2] + v[2] * f[0];
    }
    const T =
      s.kind === "force"
        ? this.force.T
        : s.kind === "angle"
          ? this.motion.T
          : s.kind === "moment"
            ? this.moment.T
            : s.kind === "activation"
              ? this.act.T
              : s.kind === "mforce"
                ? this.mforce.T
                : s.T;
    const c =
      s.kind === "force"
        ? n.v["xyz".indexOf(s.b)]
        : s.kind === "angle"
          ? this.motion.map[n]
          : s.kind === "activation"
            ? this.act.map[n]
            : s.kind === "mforce"
              ? this.mforce.map[n]
              : n;
    if (t < T.t[0] - 0.004 || t > T.t[T.n - 1] + 0.004) return NaN;
    let v = F.at(T, c, t);
    if (s.kind === "angle" && !T.deg && this.model.coords[n].rot) v *= 180 / Math.PI;
    return v;
  }
  /* places of the markers in the frame that is closest to a moment; missing markers are left out */
  markersAt(t) {
    const m = this.markers;
    if (!m) return [];
    let a = 0,
      b = m.t.length - 1;
    if (b < 0 || t < m.t[0] - 0.02 || t > m.t[b] + 0.02) return [];
    while (b - a > 1) {
      const k = (a + b) >> 1;
      m.t[k] <= t ? (a = k) : (b = k);
    }
    const P = m.P[t - m.t[a] < m.t[b] - t ? a : b].filter(Boolean),
      U = this.model.turn;
    return U ? P.map((p) => mv(U, p)) : P;
  }
  /* the upward part of a force in row i of its table, in the lab as it is drawn */
  lift(f, i) {
    const T = this.force.T,
      F = f.v.map((k) => T.c[k][i]),
      U = this.model.turn;
    if (f.inV) return Math.hypot(...F) > 1 ? mv(this.pose(T.t[i], true).B[f.inV].R, F)[1] : 0;
    return U ? mv(U, F)[1] : F[1];
  }
  forcesAt(t) {
    const o = [];
    if (this.force) {
      const T = this.force.T;
      if (t < T.t[0] - 0.004 || t > T.t[T.n - 1] + 0.004) return o;
      for (const [k, f] of this.force.list.entries()) {
        const v = F.forceAt(T, f, t);
        /* a force can be written down in the axes of a body that moves */
        if (f.inV || f.inP) {
          const P = this.pose(t, true);
          if (f.inV) v.F = mv(P.B[f.inV].R, v.F);
          if (f.inP) v.P = xp(P.B[f.inP], v.P);
        }
        /* a lab whose vertical is not y (see upright in osim.js) */
        const U = this.model.turn;
        if (U && !f.inV) v.F = mv(U, v.F);
        if (U && !f.inP) v.P = mv(U, v.P);
        if (Math.hypot(...v.F) > 20 && v.P.every((x) => Math.abs(x) < 100)) o.push({ k, s: f.side, foot: f.foot, ...v });
      }
    }
    return o;
  }
  /* the foot that carries the body alone in the part that is shown, or nothing */
  alone() {
    const [a, b] = this.range,
      w = { r: 0, l: 0 };
    if (this.force && b > a)
      for (let i = 0; i <= 80; i++)
        for (const f of this.forcesAt(a + ((b - a) * i) / 80)) if (f.foot && f.s in w) w[f.s] += Math.max(0, f.F[1]);
    return w.r > 49 * w.l ? "r" : w.l > 49 * w.r ? "l" : "";
  }
  /* true if the file has activations above 1. Then 1 is only the end of the colours, not the limit of the model */
  over() {
    return !!this.act && !this.act.holds.per && this.act.holds.hi > 1.02;
  }
  /* the only side of which the files hold values of muscles, or nothing */
  only() {
    const A = this.act || this.mforce,
      s = new Set(A ? Object.keys(A.map).map(sideOf).filter(Boolean) : []);
    return s.size === 1 ? [...s][0] : "";
  }
  /* joints at the end of their range and muscles at full activation: there the numbers were held back by the model.
     Less than 1 % of the file is not reported. */
  held() {
    const M = this.model,
      joints = [],
      muscles = [];
    if (this.motion) {
      const T = this.motion.T,
        f = T.deg ? 1 : 180 / Math.PI;
      for (const n in this.motion.map) {
        const c = M.coords[n],
          [lo, hi] = c.range.map((v) => (v * 180) / Math.PI);
        /* only a clamped coordinate is held inside its range by OpenSim */
        if (!c.rot || c.locked || !c.clamped || !isFinite(lo) || !isFinite(hi) || M.couplers.some((x) => x.d === n)) continue;
        let a = 0,
          b = 0,
          p = Infinity,
          q = -Infinity;
        for (const v of T.c[this.motion.map[n]]) {
          if (v * f < lo + 0.1) a++;
          if (v * f > hi - 0.1) b++;
          p = Math.min(p, v * f);
          q = Math.max(q, v * f);
        }
        if (q - p > 1 && Math.max(a, b) > 0.01 * T.n) joints.push([n, Math.max(a, b) / T.n, a > b ? lo : hi]);
      }
    }
    if (this.act) {
      const T = this.act.T;
      for (const n in this.act.map) {
        let k = 0;
        for (const v of T.c[this.act.map[n]]) if (v > 0.995) k++;
        if (k > 0.01 * T.n) muscles.push([n, k / T.n]);
      }
    }
    return [joints, muscles].map((l) => l.sort((x, y) => y[1] - x[1]));
  }
  /* joint centres whose way is drawn as a trace of light: hip, knee, ankle and toes; without legs, every joint */
  lights() {
    if (this.lit) return this.lit;
    const M = this.model,
      l = M.joints.filter((J) => J.a.body !== "ground"),
      leg = l.filter((J) => /femur|tibia|shank|talus|toes/i.test(J.b.body)),
      use = leg.length ? leg : l;
    return (this.lit = use.map((J) => ({
      s: sideOf(J.b.body) || sideOf("_" + J.b.body),
      at: (P) => xp(P.B[J.b.body], J.b.X.p),
    })));
  }
  maxForce() {
    if (this.mf) return this.mf;
    let m = 0;
    if (this.force)
      for (const f of this.force.list) {
        const T = this.force.T;
        for (let i = 0; i < T.n; i++) m = Math.max(m, Math.hypot(...f.v.map((k) => T.c[k][i])));
      }
    return (this.mf = m || 1);
  }
  /* stick figure for the time strip: from joint to joint */
  /* the body as on Marey's geometric plates: he covered his model in black and left only a few bright lines. One leg, one arm and the
     trunk from joint to joint, and the other leg. s: the side in front. null for models without a leg. */
  chrono(t, s) {
    const P = this.pose(t, true),
      M = this.model,
      c = {};
    for (const J of M.joints) if (!this.body.off.has(J.b.body)) c[J.b.body] = xp(P.B[J.b.body], J.b.X.p);
    const names = Object.keys(c),
      find = (re, side) => names.find((n) => re.test(base(n)) && sideOf(n) === side),
      far = (n) =>
        n &&
        xp(
          P.B[n],
          M.bodies[n].com.map((v) => v * 1.9),
        ),
      leg = (side) => {
        const l = [/^(femur|thigh)$/i, /^(tibia|shank)$/i, /^talus$/i, /^(calcn|foot)$/i, /^toes$/i]
          .map((re) => find(re, side))
          .filter(Boolean);
        return l.length > 2 ? [...l.map((n) => c[n]), far(l[l.length - 1])] : null;
      },
      other = s === "l" ? "r" : "l",
      near = leg(s);
    if (!near) return null;
    const top = names.find((n) => /torso|thorax|trunk/i.test(n)),
      arm = [/^(humerus|upper_?arm)$/i, /^(ulna|forearm|lower_?arm)$/i, /^hand$/i].map((re) => find(re, s)).filter(Boolean);
    return {
      near,
      far: leg(other),
      trunk: top ? [near[0], c[top], xp(P.B[top], [0, 0.56, 0])] : null,
      arm: arm.length > 1 ? arm.map((n) => c[n]) : null,
    };
  }
  sticks(t) {
    const P = this.pose(t, true),
      M = this.model,
      c = {},
      L = [];
    for (const J of M.joints) c[J.b.body] = xp(P.B[J.b.body], J.b.X.p);
    for (const J of M.joints) {
      if (this.body.off.has(J.b.body) || J.a.body === "ground") continue;
      const a = c[J.a.body],
        b = c[J.b.body];
      const sd = sideOf(J.b.body) || sideOf("_" + J.b.body);
      if (a && b) L.push([a, b, sd]);
      if (!M.joints.some((K) => K.a.body === J.b.body)) {
        const e = xp(
          P.B[J.b.body],
          M.bodies[J.b.body].com.map((v) => v * 1.9),
        );
        if (dist(b, e) > 0.02) L.push([b, e, sd]);
      }
    }
    const top = Object.keys(M.bodies).find((b) => /torso|thorax/i.test(b));
    if (top && !this.body.off.has(top)) {
      const n = M.joints.find((J) => J.b.body === top);
      if (n) L.push([c[top], xp(P.B[top], [0, 0.56, 0]), "", true]);
    }
    return L;
  }
}
/* the last part of a column name, without its path and without what it holds: /forceset/soleus_r/activation -> soleus_r */
const last = (c) => {
  const w = c.split(/[/|]/).filter(Boolean);
  if (
    w.length > 1 &&
    /^(value|activation|speed|fiber_length|normalized_fiber_length|fiber_force|tendon_force|actuation|excitation)$/.test(
      w[w.length - 1],
    )
  )
    w.pop();
  return (w[w.length - 1] || c).replace(/\.(activation|force|excitation)$/i, "");
};
/* activations that were written down in per cent */
function percent(T, mu) {
  const c = { ...T.c };
  for (const k in mu.map) c[mu.map[k]] = T.c[mu.map[k]].map((v) => v / 100);
  return { ...T, c };
}
const EMG = {
  soleus: ["soleus"],
  gastrocnemius: ["gasmed", "med_gas", "gastroc"],
  medialgastrocnemius: ["gasmed", "med_gas"],
  gastrocnemiusmedialis: ["gasmed", "med_gas"],
  lateralgastrocnemius: ["gaslat", "lat_gas"],
  gastrocnemiuslateralis: ["gaslat", "lat_gas"],
  tibialisanterior: ["tibant", "tib_ant"],
  medialhamstrings: ["semimem", "semiten", "hamstrings"],
  semitendinosus: ["semiten"],
  semimembranosus: ["semimem"],
  bicepsfemoris: ["bflh", "bifemlh"],
  vastuslateralis: ["vaslat", "vas_lat", "vasti"],
  vastusmedius: ["vasmed", "vas_med"],
  vastusmedialis: ["vasmed", "vas_med"],
  rectusfemoris: ["recfem", "rect_fem"],
  gluteusmaximus: ["glmax1", "glmax2", "glmax3", "glut_max"],
  gluteusmedius: ["glmed1", "glmed2", "glmed3"],
  peroneuslongus: ["perlong", "per_long"],
};
function emgOf(T, M) {
  const have = new Set(M.muscles.map((m) => base(m.n))),
    map = {},
    max = {},
    /* channels of both legs in one file: the leg with more channels is used, and the notes say so */
    count = { r: 0, l: 0 };
  /* a channel may be called after what it is used for (soleus_l_activation in a file of measured EMG) */
  const plain = (c) => c.replace(/[_. ]?(activation|excitation)$/i, "");
  for (const c of T.names) if (sideOf(plain(c))) count[sideOf(plain(c))]++;
  const both = count.r > 0 && count.l > 0,
    use = both ? (count.l > count.r ? "l" : "r") : "";
  let side = use;
  for (const c of T.names) {
    const cc = plain(c);
    if (use && sideOf(cc) && sideOf(cc) !== use) continue;
    side = side || sideOf(cc);
    const b = base(cc).replace(/^emg[_. ]?|[_. ]?emg$/gi, ""),
      k = b.toLowerCase().replace(/[^a-z]/g, "");
    const to = have.has(b) ? [b] : (EMG[k] || []).filter((x) => have.has(x));
    if (!to.length) continue;
    let m = 0;
    for (const v of T.c[c]) if (v > m) m = v;
    if (!m) continue;
    max[c] = m;
    for (const x of to) if (!(x in map)) map[x] = c;
  }
  return Object.keys(map).length ? { map, max, side, both } : null;
}

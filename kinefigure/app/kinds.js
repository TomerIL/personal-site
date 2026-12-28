/* What a table with one column for every muscle or joint holds. Activations, forces, moment arms, fibre lengths and powers all have the same
   column names, so the columns do not tell. OpenSim says it in three places: behind the column names (/activation), in the title of the table,
   and at the end of the file name (trial_Analysis_quantity.sto). The name of a trial can hold any word, as in power_clean_activation.sto;
   that is why the title and the end of the name count more than the rest. If nothing says it, the numbers decide, and the list under
   Open files says that they did. */
import { base, muscleName, jointName } from "./names.js";
import { fmt } from "./marks.js";
const WORDS = [
  ["arm", /moment[_ ]?arms?/gi],
  ["pennation", /pennation(?![_ ]?angular)/gi],
  ["turn", /angular[_ ]?velocit(y|ies)/gi],
  ["length", /lengths?/gi],
  ["velocity", /(?<!angular[_ ]?)velocit(y|ies)/gi],
  ["speed", /speeds?/gi],
  ["acceleration", /accelerations?/gi],
  ["power", /powers?/gi],
  ["error", /errors?|perr/gi],
  ["control", /controls?|excitations?/gi],
  ["moment", /moments?(?![_ ]?arm)/gi],
  ["activation", /activations?/gi],
  ["force", /forces?/gi],
];
const SAY = {
  arm: "moment arms of muscles",
  pennation: "pennation angles",
  turn: "angular velocities",
  length: "lengths of muscles or fibres",
  velocity: "velocities",
  speed: "speeds",
  acceleration: "accelerations",
  power: "powers",
  error: "errors",
  control: "excitations (controls), not activations",
  moment: "moments of single muscles",
  force: "forces of actuators",
  activation: "activations",
};
/* the last of these words in a text: what it is and where it stands */
function last(s) {
  let q = null;
  for (const [k, re] of WORDS)
    for (const m of s.matchAll(re)) {
      const e = m.index + m[0].length;
      if (!q || e > q.e) q = { k, i: m.index, e };
    }
  return q;
}
/* NormalizedFiberLength -> normalized fibre length */
const spell = (s) =>
  s
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/fiber/g, "fibre")
    .replace(/^norm /, "normalized ")
    .replace(/^length$/, "muscle-tendon length")
    .replace(/(power|speed|force)s$/, "$1");
/* the exact names of OpenSim's analyses */
const OWN = /(MuscleAnalysis|Actuation|StaticOptimization|Kinematics)_([A-Za-z]+)(?:_(.+))?$/;
const bare = (n) => n.replace(/\.[^.]*$/, "");
/* what the name says that OpenSim gave to a file. Returns {k, words, about} or null */
function named(name) {
  const m = OWN.exec(name);
  if (m && m[1] === "Kinematics") return { k: { q: "angle", u: "speed", dudt: "acceleration" }[m[2]] || "angle" };
  const h = m && last(m[2]);
  if (h)
    return {
      k: h.k,
      words: m[1] === "MuscleAnalysis" ? spell(m[2]) : "",
      about: h.k === "arm" || h.k === "moment" ? m[3] || "" : "",
    };
  return /_pErr$/i.test(name) ? { k: "error" } : /_controls$/i.test(name) ? { k: "control" } : null;
}
/* true for a file that carries the name of one of OpenSim's own analyses: what a model calculated, not a measurement */
export const fromTool = (n) => !!named(bare(n));
/* a table with columns named like joint coordinates that holds something else than their values: speeds, accelerations, forces of actuators,
   errors. Only by the exact names and titles that OpenSim writes. Null if it may be a motion */
export function notMotion(n, title, deg) {
  const q =
    named(bare(n)) ||
    (/^(speeds|accelerations|positionerrors|controls|modelforces|actuator(forces|speeds|powers))$/i.test(title) && last(title));
  /* other programs call such a table torques or moments (CEINMS: Torques.sto, one column for each joint). Only where the
     file name ends with that word (coordinates_torque_driven.sto is a motion), and not for a file that says it is in degrees */
  if (!q && !deg && /(^|[^a-z])(torques?|moments?)$/i.test(bare(n)))
    return { k: "torque", words: "", about: "", say: "torques or moments" };
  return q && q.k !== "angle" && q.k !== "activation" ? { k: q.k, words: q.words || "", about: "", say: SAY[q.k] } : null;
}
/* n: file name; T: table; map: muscle -> column.
   Returns {k: "activation" | "force", guess, per} or {k, words, about, say} for a table that must not colour the muscles */
export function holds(n, T, map) {
  const name = bare(n),
    title = T.title || "",
    all = name + " " + title,
    ends = (w) => Object.values(map).some((c) => new RegExp("[/.]" + w + "$", "i").test(c));
  let lo = 0,
    hi = 0;
  for (const k in map)
    for (const v of T.c[map[k]]) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  const fits = lo >= -0.02 && hi <= 1.02,
    main = (h) => h && /^(activation|force)$/.test(h.k),
    pick = () => {
      if (ends("activation")) return { k: "activation" };
      if (ends("excitation")) return { k: "control" };
      const own = named(name);
      if (own) return own;
      /* a title in words. One with digits or underscores may be the name of a trial */
      const t = /^[A-Za-z ,.()%-]+$/.test(title) && last(title);
      if (main(t) || (t && t.e === title.length)) return { k: t.k, words: /^[A-Za-z]+$/.test(title) && t.i ? spell(title) : "" };
      const h = last(name);
      if (h && h.e === name.length && !(fits && !main(h) && /activation/i.test(name))) return { k: h.k, byName: !main(h) };
      if (/activation/i.test(all) && (fits || !/force/i.test(all))) return { k: "activation" };
      if (/force/i.test(all)) return { k: "force" };
      return { k: fits ? "activation" : "force", guess: true };
    },
    q = pick(),
    no = (say, words = "value", unit = "") => ({ k: "", words, unit, about: "", say });
  if (q.k !== "activation" && q.k !== "force") return { words: "", about: "", ...q, say: SAY[q.k] };
  /* a muscle can only pull, and an activation begins at 0; values a little below come from filters */
  if (lo < -0.02 * Math.max(1, hi))
    return no(
      `numbers below zero (down to ${fmt(+lo.toPrecision(3))}), which no ${q.k === "force" ? "muscle force" : "activation"} can have`,
      q.words || q.k,
      q.k === "force" ? "N" : "",
    );
  if (q.k === "force") {
    /* a name such as S01_BW_squat may mean the exercise, so the numbers have to be small as well */
    if (hi < 60 && /body[_ ]?weights?|(^|[_\W])x?bw([_\W]|$)|normali[sz]ed/i.test(all))
      return no("muscle forces that are not in newtons. This page needs newtons", "force (not in newtons)");
    /* of several files with muscle forces the one with the whole force colours the muscles: 3 whole or tendon force, 2 force of the
       fibres, 1 active part, 0 passive part */
    const w = q.words || "",
      rank = /passive/.test(w) ? 0 : /active/.test(w) ? 1 : /fibre/.test(w) ? 2 : 3;
    return { ...q, words: /^(muscle|actuator|model)?\s*force$/.test(w) ? "" : w, hi, rank };
  }
  if (hi > 150) return no(`numbers up to ${Math.round(hi)}, which are no activations`);
  /* numbers between 1 and 10 are read as per cent only if the file says so: they are more likely activations that went over 1 */
  return { ...q, hi, per: hi > 10 || (hi > 1.02 && /per[_ -]?cent|%/i.test(all)) };
}
/* what to call a curve from such a table, and its unit. x: {T, holds}; b: name without side; joint: the column is a joint coordinate */
export function curve(x, b, joint, M) {
  const { k, words, about } = x.holds,
    T = x.T,
    W = {
      arm: "moment arm",
      pennation: "pennation angle",
      turn: "angular velocity",
      velocity: "velocity",
      acceleration: "acceleration",
      control: "excitation",
    },
    at = about ? base(about) : "",
    kc = at && M.coords[about],
    /* a moment arm above zero raises the coordinate; some models count knee flexion below zero */
    way =
      at &&
      (kc && /^knee_(angle|flexion)$/.test(at) && below(kc)
        ? "knee extension"
        : jointName(at).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())),
    what = (words || W[k] || k) + (at ? " for " + way : ""),
    turn = joint ? joint.rot : false,
    deg = T.deg ? "\u00b0" : "rad",
    u = /^normalized/.test(what)
      ? ""
      : {
          arm: "m",
          pennation: deg,
          turn: deg + "/s",
          length: "m",
          velocity: joint && turn ? deg + "/s" : "m/s",
          speed: joint && turn ? deg + "/s" : "m/s",
          acceleration: joint && turn ? deg + "/s\u00b2" : "m/s\u00b2",
          power: "W",
          moment: "N\u00b7m",
          error: joint ? (turn ? deg : "m") : "",
          force: joint ? (turn ? "N\u00b7m" : "N") : "N",
        }[k] ||
        x.holds.unit ||
        "";
  const name = !joint ? muscleName(b) : /^knee_(angle|flexion)$/.test(b) && below(joint) ? "Knee extension" : jointName(b),
    /* a second file with the same kind of numbers is told apart by its name */
    tail = (joint && k === "force" ? "actuator" : what) + (x.same ? " in " + bare(x.n) : ""),
    unit = k === "activation" && x.holds.per ? "%" : u;
  return {
    t: name + ", " + tail,
    u: unit,
    name,
    group: tail[0].toUpperCase() + tail.slice(1) + (unit ? " (" + unit + ")" : "") + (k ? "" : " in " + bare(x.n)),
  };
}
/* true if a joint coordinate counts flexion below zero */
export const below = (c) => {
  const [lo, hi] = (c && c.range) || [0, 0];
  return lo < 0 && -lo > Math.abs(hi);
};

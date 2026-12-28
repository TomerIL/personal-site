/* What the pictures look like: three looks, and the colours of muscle activity. */
import { scale, lin, hex } from "./color.js";
const L3 = (h) => lin(hex(h));
/* One idea for all of them: resting muscle steps back, active muscle comes forward, and equal steps of activation are equal steps
   of lightness. The colour of the ground force is far from every colour on the scale.
   fill: the light colour under curves and in bands, where the height gives the value. */
export const TINTS = {
  /* the guide: red is a working muscle, green is the push of the ground */
  red: {
    name: "Red",
    black: {
      fill: "#e8564a",
      sc: ["#51424f", "#883f43", "#b83334", "#e02b2b", "#fd3a33", "#fe6f58", "#fe9577", "#feb797", "#fed4b9"],
      force: "#4bd08c",
      force2: "#2f8560",
    },
    white: {
      fill: "#ec9a8a",
      sc: ["#ecdfd4", "#e9c2b3", "#e7a491", "#e58370", "#e25d4b", "#db2d23", "#c2040e", "#a00410", "#7c1117"],
      force: "#0a7a45",
      force2: "#5fa583",
    },
  },
  gold: {
    name: "Gold",
    black: {
      fill: "#e0a23c",
      sc: ["#474645", "#655549", "#846649", "#a47747", "#c38845", "#de9c3f", "#f2b53f", "#fbd05f", "#fded98"],
      force: "#7fbcff",
      force2: "#4d7599",
    },
    white: {
      fill: "#f0c04a",
      sc: ["#e8dec4", "#dfcb96", "#d6b967", "#cba73c", "#bf9514", "#b18300", "#a27100", "#926100", "#815201"],
      force: "#2f5fa8",
      force2: "#6b8fc6",
    },
  },
  cobalt: {
    name: "Cobalt",
    black: {
      fill: "#3f86e8",
      sc: ["#3d3c72", "#4d4aa6", "#565dd1", "#5676f1", "#4894ff", "#2eb5f9", "#53d1f2", "#89e8ef", "#c2fcf4"],
      force: "#ffb84d",
      force2: "#9c7338",
    },
    white: {
      fill: "#86c8ec",
      sc: ["#bbe8ec", "#98d0d1", "#6ab9c5", "#28a2bf", "#0586b8", "#0568b7", "#2049ad", "#292f8f", "#231c65"],
      force: "#a8540c",
      force2: "#cc7e49",
    },
  },
  orchid: {
    name: "Orchid",
    black: {
      fill: "#b565e0",
      sc: ["#443a71", "#6043a2", "#804dca", "#a25be4", "#c46ef0", "#e783f1", "#ffa1e2", "#ffc8d3", "#ffe9e2"],
      force: "#a6e06a",
      force2: "#668a44",
    },
    white: {
      fill: "#dba6dd",
      sc: ["#e9d7f0", "#dcb8dc", "#ce99cb", "#c179bc", "#b258b1", "#9f36a7", "#801d95", "#59157c", "#34105e"],
      force: "#00725f",
      force2: "#509e8b",
    },
  },
  sea: {
    name: "Sea",
    black: {
      fill: "#2fae94",
      sc: ["#31406d", "#305881", "#287292", "#2a8b9c", "#23a79d", "#37c290", "#82d781", "#c1e977", "#fcf979"],
      force: "#d9a6ff",
      force2: "#86689d",
    },
    white: {
      fill: "#8bd0a4",
      sc: ["#e5e8c2", "#c4d28d", "#96bd6b", "#64a765", "#30906a", "#01756d", "#025a66", "#01405e", "#1a2060"],
      force: "#b9350a",
      force2: "#dd7256",
    },
  },
};
/* engraved look: the share of ink at 1. A little white stays, so that the form of a fully active muscle can still be seen. */
export const FULL = 0.94;
const INK = ["#f9f9f9", "#dbdbdb", "#bdbdbd", "#a0a0a0", "#848484", "#696969", "#4f4f4f", "#363636", "#1f1f1f"];
const basic = {
  uFib: 0.3,
  uBump: 1,
  uGrain: 1,
  uSoft: 0.12,
  key: 0.4,
  kx: 0.6,
  ky: 0.75,
  kz: 0.8,
  size: 0.35,
  uInk: 0,
  uTone: 0,
  uSheen: 0,
};
/* bone and bone2: dry bone, and the stains in its hollows and at its ends. uPat: how much of them; uStri: grain along the shaft;
   uPit: pores */
const LOOK = {
  black: {
    ...basic,
    bone2: "#7f6e57",
    uSoft: 0.22,
    uGrain: 1.35,
    uPit: 0.8,
    uStri: 1.2,
    uPat: 0.9,
    bg: "#070b24",
    ink: "#f5f2ea",
    soft: "#9ca1c4",
    faint: "#2b3163",
    mark: "#ff7ab2",
    bone: "#cbc3b2",
    tendon: "#8b857b",
    neutral: "#424446",
    clay: "#b7aca1",
    uAmb: 0.03,
    uAmbM: 0.84,
    uDif: 0.52,
    uDifM: 0.12,
    cav: 0.85,
    knee: 0.3,
    uSpec: 0,
    uSheen: 0.35,
    uRim: 0,
    uFib: 0.7,
    uBump: 2.2,
    uTone: 0.6,
    rim: "#c9ced6",
    key: 0.6,
    kw: 1.9,
    sw: 0.35,
    ground: 0,
    hull: 0,
    line: "#000000",
    shade: [0, 0, 0],
    glow: 1,
  },
  white: {
    ...basic,
    bone2: "#94805f",
    uSoft: 0.22,
    uGrain: 1.35,
    uPit: 0.8,
    uStri: 1.2,
    uPat: 0.9,
    bg: "#ffffff",
    ink: "#080c28",
    soft: "#5b607e",
    faint: "#d8d1c1",
    mark: "#c81e68",
    bone: "#d9d1c1",
    tendon: "#e0dcd3",
    neutral: "#e3e4e4",
    clay: "#b5a598",
    uAmb: 0.2,
    uAmbM: 0.87,
    uDif: 0.62,
    uDifM: 0.105,
    cav: 0.5,
    uSpec: 0,
    uSheen: 0.12,
    uFib: 0.5,
    uBump: 2,
    uRim: 0,
    key: 0.6,
    kw: 1.9,
    sw: 0.35,
    ground: 0.42,
    reach: 0.86,
    hull: 0.3,
    line: "#6b6254",
    line2: "#aaa08f",
    shade: [0, 0, 0],
    glow: 0,
  },
  line: {
    ...basic,
    bg: "#ffffff",
    ink: "#000000",
    soft: "#7d7d7d",
    faint: "#cfcfcf",
    mark: "#000000",
    bone: "#ffffff",
    tendon: "#ffffff",
    neutral: "#ffffff",
    clay: "#cfcfcf",
    uAmb: 0.9,
    uAmbM: 0.9,
    uDif: 0.1,
    uDifM: 0.1,
    uSpec: 0,
    uRim: 0,
    uBump: 0,
    uGrain: 0,
    uFib: 0,
    uInk: 0.0036,
    kw: 1.2,
    sw: 0.95,
    ground: 0,
    hull: 0.42,
    line: "#000000",
    shade: [0, 0, 0],
    glow: 0,
  },
};
const made = {};
/* a look in one of the colours */
export function look(id, tint = "red") {
  const k = id === "line" ? "line" : id + "|" + tint;
  if (made[k]) return made[k];
  const b = LOOK[id],
    t = (TINTS[tint] || TINTS.red)[id] || { sc: INK, force: "#000000", force2: "#8c8c8c" },
    L = { ...b, id, tint: id === "line" ? "" : tint, force: t.force, force2: t.force2, fill: t.fill, sc: scale(t.sc), stops: t.sc };
  L.uBone = L3(L.bone);
  L.uBone2 = L3(L.bone2 || L.bone);
  L.uLine = L3(L.line);
  L.uRimC = L3(L.rim || "#ffffff");
  L.uLine2 = L3(L.line2 || L.line);
  L.ten = L.uTen = L3(L.tendon);
  L.neu = L3(L.neutral);
  /* muscles without a value: the colour of clay, which is on none of the scales */
  L.mid = L3(L.clay);
  return (made[k] = L);
}
export const LOOKS = { black: LOOK.black, white: LOOK.white, line: LOOK.line };

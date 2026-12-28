/* The small drawings on the tabs. Each one shows what its tab makes, drawn from the movement that is open: stick figures from the
   recording, and the curve that stands first in the figure. They are signs, not pictures to read values from. */
const W = 76,
  H = 36,
  FLOOR = H - 2;
const n1 = (v) => v.toFixed(1);
/* one stick figure: x of the pelvis, height of the ground, millimetres of the sign per metre */
function stick(D, t, x, low, s, a = 1) {
  const c = D.pose(t, true).B[D.root].p,
    f = D.fwd,
    far = [],
    near = [];
  let head = "";
  for (const [p, q, sd, top] of D.sticks(t)) {
    const u = (v) => n1(x + ((v[0] - c[0]) * f[0] + (v[2] - c[2]) * f[2]) * s),
      y = (v) => n1(low - (v[1] - D.floor) * s);
    (sd === "l" ? far : near).push(`M${u(p)} ${y(p)}L${u(q)} ${y(q)}`);
    if (top) head = `<circle cx="${u(q)}" cy="${y(q)}" r="${n1(Math.max(1.1, 0.085 * s))}" fill="currentColor" stroke="none"/>`;
  }
  return `<g opacity="${a}"><path opacity=".5" d="${far.join("")}"/><path d="${near.join("")}"/>${head}</g>`;
}
const ground = (d) => `<path class="ground" d="${d}"/>`,
  svg = (s) =>
    `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
/* the curve as a path in a box, or null if nothing in it changes */
function trace(D, s, x0, x1, y0, y1) {
  if (!s) return null;
  const [a, b] = D.range,
    runs = Object.keys(s.sides).map((sd) => {
      const v = Array.from({ length: 41 }, (_, i) => D.val(s, sd, a + ((b - a) * i) / 40)),
        ok = v.filter(Number.isFinite);
      return { v, lo: Math.min(...ok), hi: Math.max(...ok), full: ok.length === v.length };
    }),
    best = runs.filter((r) => r.full && r.hi - r.lo > 1e-9).sort((p, q) => q.hi - q.lo - (p.hi - p.lo))[0];
  if (!best) return null;
  return best.v
    .map(
      (v, i) => `${i ? "L" : "M"}${n1(x0 + ((x1 - x0) * i) / 40)} ${n1(y1 - ((v - best.lo) / (best.hi - best.lo)) * (y1 - y0))}`,
    )
    .join("");
}
export function signs(D, first) {
  const [a, b] = D.range,
    at = (k) => a + (b - a) * k,
    tall = Math.max(0.05, D.tall),
    wide = Math.max(0.05, D.wide),
    /* as tall as there is room, but not wider than its share of the sign */
    fit = (h, w) => Math.min(h / tall, w / wide),
    s = fit(FLOOR - 3, D.lies ? 34 : 30),
    row = (n, low, k) =>
      Array.from({ length: n }, (_, i) => stick(D, at(n > 1 ? i / (n - 1) : 0.5), 8 + ((W - 16) * i) / (n - 1), low, k)).join(""),
    n = D.lies ? 2 : 5,
    small = fit(11.5, D.lies ? 26 : 18),
    mid = D.motion ? at(0.42) : a,
    curve = trace(D, first, 5, W - 3, 18, FLOOR - 3);
  return {
    plate: svg(row(n, FLOOR - 1, s) + ground(`M1 ${FLOOR + 1}H${W - 1}`)),
    /* a graph; the figures above it stay small */
    figure: svg(
      `<g transform="translate(2 0)">${row(D.lies ? 2 : 3, 12.5, small)}</g>` +
        `<path opacity=".7" d="M2 16V${FLOOR + 1}H${W - 1}"/>` +
        `<path class="ground" stroke-width="1.7" d="${curve || `M5 ${FLOOR - 3}C22 ${FLOOR - 3} 26 18 39 18S56 ${FLOOR - 3} ${W - 3} ${FLOOR - 3}`}"/>`,
    ),
    /* the bar of a player, and the sign for play */
    film: svg(
      stick(D, mid, 25, FLOOR - 3, fit(FLOOR - 5, 34)) +
        `<path fill="currentColor" d="M50 9.5V22.5L61 16Z"/><path opacity=".5" d="M1 ${FLOOR + 0.2}H${W - 1}"/>` +
        ground(`M1 ${FLOOR + 0.2}H31`) +
        `<circle cx="31" cy="${FLOOR + 0.2}" r="1.8" fill="currentColor" stroke="none"/>`,
    ),
    /* a way around the body */
    solid: svg(
      `<path opacity=".45" d="M2 21C2 17.4 12.7 14.5 26 14.5S50 17.4 50 21"/>` +
        stick(D, mid, 26, FLOOR - 1, s) +
        ground(`M2 21C2 24.6 12.7 27.5 26 27.5C34.5 27.5 42 26.3 46.3 24.5M41.6 23.2L46.6 24.4L43.6 28.6`),
    ),
  };
}

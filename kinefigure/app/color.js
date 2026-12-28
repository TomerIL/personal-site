/* Colours. Scales are mixed in OKLab, so that equal steps in the data look like equal steps. */
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255),
  lin = (c) => c.map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))),
  srgb = (c) => c.map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)),
  toHex = (c) =>
    "#" +
    c
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v * 255)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
export const lab = (c) => {
  const [r, g, b] = lin(c),
    l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
export const unlab = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.max(0, Math.min(1, v)));
};
/* a scale from a list of colours; gives linear light for the renderer */
export function scale(stops) {
  const L = stops.map((h) => lab(hex(h))),
    n = L.length - 1,
    T = new Float32Array(257 * 3);
  for (let i = 0; i <= 256; i++) {
    const x = (i / 256) * n,
      k = Math.min(n - 1, Math.floor(x)),
      t = x - k,
      c = unlab(L[k].map((v, j) => v + t * (L[k + 1][j] - v)));
    T.set(c, 3 * i);
  }
  const f = (t) => {
    const i = 3 * Math.round(Math.max(0, Math.min(1, t)) * 256);
    return [T[i], T[i + 1], T[i + 2]];
  };
  f.css = (t) => toHex(srgb(f(t)));
  return f;
}

/* One drawing, four outputs. All places are in millimetres, all line widths and letters in points, so that a 0.5 pt line is 0.5 pt on paper. */
const PT = 25.4 / 72,
  esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]),
  f = (x) => +x.toFixed(3);
/* the letters in the pictures: the page's own, or the ones that many journals ask for (same widths as Arial) */
export const FACES = {
  archivo: {
    css: '"Archivo Plate", Archivo, Arial, sans-serif',
    r: 500,
    svg: "Archivo, Arial, Helvetica, sans-serif",
    file: "data/pdffont-archivo.json",
  },
  arial: { css: "Arimo, Arial, sans-serif", r: 400, svg: "Arial, Arimo, Helvetica, sans-serif", file: "data/pdffont.json" },
};
let face = FACES.archivo;
export const setFace = (n) => (face = FACES[n] || FACES.archivo),
  faceNow = () => face;
export class Screen {
  constructor(g, k) {
    this.g = g;
    this.k = k;
  }
  set(o) {
    const g = this.g;
    g.globalAlpha = o.a ?? 1;
    g.lineWidth = (o.w ?? 0.5) * PT * this.k;
    g.strokeStyle = o.c || "#000";
    g.lineCap = o.cap || "butt";
    g.lineJoin = o.join || "round";
    g.setLineDash((o.dash || []).map((d) => d * PT * this.k));
  }
  line(p, o = {}) {
    const g = this.g,
      k = this.k;
    g.save();
    this.set(o);
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(q[0] * k, q[1] * k) : g.moveTo(q[0] * k, q[1] * k)));
    g.stroke();
    g.restore();
  }
  poly(p, o = {}) {
    const g = this.g,
      k = this.k;
    g.save();
    g.globalAlpha = o.a ?? 1;
    g.fillStyle = o.c;
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(q[0] * k, q[1] * k) : g.moveTo(q[0] * k, q[1] * k)));
    g.closePath();
    g.fill();
    g.restore();
  }
  /* a shape filled from y1 (colour 0) up to y0 (colour 1) */
  area(p, y0, y1, css) {
    const g = this.g,
      k = this.k,
      G = g.createLinearGradient(0, y1 * k, 0, y0 * k);
    for (let i = 0; i <= 32; i++) G.addColorStop(i / 32, css(i / 32));
    g.save();
    g.fillStyle = G;
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(q[0] * k, q[1] * k) : g.moveTo(q[0] * k, q[1] * k)));
    g.closePath();
    g.fill();
    g.restore();
  }
  rect(x, y, w, h, o = {}) {
    const g = this.g,
      k = this.k;
    g.save();
    g.globalAlpha = o.a ?? 1;
    g.fillStyle = o.c;
    g.fillRect(x * k, y * k, w * k, h * k);
    g.restore();
  }
  font(o) {
    return `${o.b ? 700 : face.r} ${(o.pt || 7) * PT * this.k}px ${face.css}`;
  }
  text(x, y, s, o = {}) {
    const g = this.g,
      k = this.k;
    g.save();
    g.globalAlpha = o.a ?? 1;
    g.fillStyle = o.c || "#000";
    g.font = this.font(o);
    g.textAlign = o.al === "r" ? "right" : o.al === "c" ? "center" : "left";
    g.textBaseline = "alphabetic";
    g.translate(x * k, y * k);
    if (o.rot) g.rotate((o.rot * Math.PI) / 180);
    if (o.halo) {
      g.strokeStyle = o.halo;
      g.lineWidth = 1.6 * PT * k;
      g.lineJoin = "round";
      g.strokeText(s, 0, 0);
    }
    g.fillText(s, 0, 0);
    g.restore();
  }
  width(s, o = {}) {
    const g = this.g;
    g.save();
    g.font = this.font(o);
    const w = g.measureText(s).width / this.k;
    g.restore();
    return w;
  }
  dot(x, y, r, o = {}) {
    const g = this.g,
      k = this.k;
    g.save();
    g.globalAlpha = o.a ?? 1;
    g.fillStyle = o.c;
    g.beginPath();
    g.arc(x * k, y * k, r * k, 0, 7);
    g.fill();
    g.restore();
  }
  image(cv, x, y, w, h, op, a) {
    const g = this.g,
      k = this.k;
    g.save();
    g.imageSmoothingQuality = "high";
    if (op) g.globalCompositeOperation = op;
    if (a !== undefined) g.globalAlpha = a;
    g.drawImage(cv, x * k, y * k, w * k, h * k);
    g.restore();
  }
  clip(x, y, w, h, fn) {
    const g = this.g,
      k = this.k;
    g.save();
    g.beginPath();
    g.rect(x * k, y * k, w * k, h * k);
    g.clip();
    fn();
    g.restore();
  }
}
/* the width of a word in millimetres, before anything is drawn */
let ruler = null;
export const wideOf = (s, o) => {
  if (!ruler) {
    const g = typeof document !== "undefined" && document.createElement("canvas").getContext;
    ruler = g
      ? new Screen(document.createElement("canvas").getContext("2d"), 8)
      : { width: (s, o) => s.length * o.pt * PT * 0.53 };
  }
  return ruler.width(s, o);
};
export class Svg {
  constructor(m) {
    this.m = m;
    this.o = [];
    this.n = 0;
  }
  st(o) {
    return `fill="none" stroke="${o.c || "#000"}" stroke-width="${f((o.w ?? 0.5) * PT)}" stroke-linecap="${o.cap || "butt"}" stroke-linejoin="${o.join || "round"}"${o.dash ? ` stroke-dasharray="${o.dash.map((d) => f(d * PT)).join(" ")}"` : ""}${o.a !== undefined && o.a < 1 ? ` opacity="${f(o.a)}"` : ""}`;
  }
  line(p, o = {}) {
    this.o.push(`<polyline points="${p.map((q) => f(q[0]) + "," + f(q[1])).join(" ")}" ${this.st(o)}/>`);
  }
  poly(p, o = {}) {
    this.o.push(
      `<polygon points="${p.map((q) => f(q[0]) + "," + f(q[1])).join(" ")}" fill="${o.c}"${o.a !== undefined && o.a < 1 ? ` opacity="${f(o.a)}"` : ""}/>`,
    );
  }
  area(p, y0, y1, css) {
    const id = "g" + this.n++;
    this.o.push(
      `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f(y1)}" y2="${f(y0)}">${[...Array(17)].map((_, i) => `<stop offset="${f(i / 16)}" stop-color="${css(i / 16)}"/>`).join("")}</linearGradient><polygon points="${p.map((q) => f(q[0]) + "," + f(q[1])).join(" ")}" fill="url(#${id})"/>`,
    );
  }
  dot(x, y, r, o = {}) {
    this.o.push(
      `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${o.c}"${o.a !== undefined && o.a < 1 ? ` opacity="${f(o.a)}"` : ""}/>`,
    );
  }
  rect(x, y, w, h, o = {}) {
    this.o.push(
      `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${o.c}"${o.a !== undefined && o.a < 1 ? ` opacity="${f(o.a)}"` : ""}/>`,
    );
  }
  text(x, y, s, o = {}) {
    this.o.push(
      `<text x="${f(x)}" y="${f(y)}" font-size="${f((o.pt || 7) * PT)}"${o.b ? ' font-weight="700"' : ""}${o.al && o.al !== "l" ? ` text-anchor="${o.al === "r" ? "end" : "middle"}"` : ""} fill="${o.c || "#000"}"${o.a !== undefined && o.a < 1 ? ` opacity="${f(o.a)}"` : ""}${o.rot ? ` transform="rotate(${o.rot} ${f(x)} ${f(y)})"` : ""}>${esc(s)}</text>`,
    );
  }
  width(s, o) {
    return this.m.width(s, o);
  }
  image(cv, x, y, w, h) {
    this.o.push(
      `<image x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" preserveAspectRatio="none" href="${cv.toDataURL("image/png")}"/>`,
    );
  }
  clip(x, y, w, h, fn) {
    const id = "c" + this.n++;
    this.o.push(
      `<clipPath id="${id}"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/></clipPath><g clip-path="url(#${id})">`,
    );
    fn();
    this.o.push("</g>");
  }
  done(W, H, title, desc) {
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}mm" height="${f(H)}mm" viewBox="0 0 ${f(W)} ${f(H)}" font-family="${face.svg}" role="img"><title>${esc(title)}</title><desc>${esc(desc)}</desc>\n${this.o.join("\n")}\n</svg>`;
  }
}
/* PDF: text stays text, with the font inside the file */
const WIN = { 8211: 150, 8217: 146, 8226: 149, 8364: 128, 8722: 150 };
const win = (s) =>
    [...s].map((c) => {
      const u = c.codePointAt(0);
      return u < 256 ? u : WIN[u] || 63;
    }),
  pdfs = (s) =>
    "(" +
    win(s)
      .map((b) =>
        b === 40 || b === 41 || b === 92
          ? "\\" + String.fromCharCode(b)
          : b < 32 || b > 126
            ? "\\" + b.toString(8).padStart(3, "0")
            : String.fromCharCode(b),
      )
      .join("") +
    ")",
  col = (h, op) => {
    const c = [1, 3, 5].map((i) => f(parseInt(h.slice(i, i + 2), 16) / 255));
    return c.join(" ") + " " + op;
  };
const hx = (c) => {
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  if (/^#[0-9a-f]{3}$/i.test(c)) return "#" + [...c.slice(1)].map((x) => x + x).join("");
  return "#000000";
};
export class Pdf {
  constructor(m, W, H) {
    this.m = m;
    this.W = W;
    this.H = H;
    this.o = [];
    this.im = [];
    this.sh = [];
    this.gs = new Map();
    this.k = 72 / 25.4;
  }
  X(x) {
    return f(x * this.k);
  }
  Y(y) {
    return f((this.H - y) * this.k);
  }
  al(a) {
    if (a === undefined || a >= 1) a = 1;
    const n = f(a);
    if (!this.gs.has(n)) this.gs.set(n, "G" + this.gs.size);
    return "/" + this.gs.get(n) + " gs";
  }
  line(p, o = {}) {
    this.o.push(
      "q",
      this.al(o.a),
      col(hx(o.c || "#000"), "RG"),
      f(o.w ?? 0.5) + " w",
      { butt: 0, round: 1, square: 2 }[o.cap || "butt"] + " J 1 j",
      "[" + (o.dash || []).map(f).join(" ") + "] 0 d",
      p.map((q, i) => this.X(q[0]) + " " + this.Y(q[1]) + (i ? " l" : " m")).join(" ") + " S",
      "Q",
    );
  }
  poly(p, o = {}) {
    this.o.push(
      "q",
      this.al(o.a),
      col(hx(o.c), "rg"),
      p.map((q, i) => this.X(q[0]) + " " + this.Y(q[1]) + (i ? " l" : " m")).join(" ") + " h f",
      "Q",
    );
  }
  area(p, y0, y1, css) {
    this.sh.push({ y0: this.Y(y0), y1: this.Y(y1), c: [...Array(33)].map((_, i) => hx(css(i / 32))) });
    this.o.push(
      "q",
      this.al(1),
      p.map((q, i) => this.X(q[0]) + " " + this.Y(q[1]) + (i ? " l" : " m")).join(" ") + " h W n",
      `/S${this.sh.length - 1} sh`,
      "Q",
    );
  }
  dot(x, y, r, o = {}) {
    const q = r * 0.5523,
      P = (a, b) => this.X(x + a) + " " + this.Y(y + b);
    this.o.push(
      "q",
      this.al(o.a),
      col(hx(o.c), "rg"),
      `${P(r, 0)} m ${P(r, q)} ${P(q, r)} ${P(0, r)} c ${P(-q, r)} ${P(-r, q)} ${P(-r, 0)} c`,
      `${P(-r, -q)} ${P(-q, -r)} ${P(0, -r)} c ${P(q, -r)} ${P(r, -q)} ${P(r, 0)} c h f`,
      "Q",
    );
  }
  rect(x, y, w, h, o = {}) {
    this.o.push(
      "q",
      this.al(o.a),
      col(hx(o.c), "rg"),
      `${this.X(x)} ${this.Y(y + h)} ${f(w * this.k)} ${f(h * this.k)} re f`,
      "Q",
    );
  }
  text(x, y, s, o = {}) {
    const w = this.width(s, o) * (o.al === "r" ? 1 : o.al === "c" ? 0.5 : 0),
      r = (-(o.rot || 0) * Math.PI) / 180,
      c = f(Math.cos(r)),
      n = f(Math.sin(r)),
      x0 = x - w * Math.cos(r),
      y0 = y + w * Math.sin(r);
    this.o.push(
      "q",
      this.al(o.a),
      "BT",
      `/${o.b ? "FB" : "FR"} ${f(o.pt || 7)} Tf`,
      col(hx(o.c || "#000"), "rg"),
      `${c} ${n} ${f(-n)} ${c} ${this.X(x0)} ${this.Y(y0)} Tm`,
      pdfs(s) + " Tj",
      "ET",
      "Q",
    );
  }
  width(s, o) {
    return this.m.width(s, o);
  }
  image(cv, x, y, w, h) {
    this.im.push(cv);
    this.o.push("q", `${f(w * this.k)} 0 0 ${f(h * this.k)} ${this.X(x)} ${this.Y(y + h)} cm /I${this.im.length - 1} Do`, "Q");
  }
  clip(x, y, w, h, fn) {
    this.o.push("q", `${this.X(x)} ${this.Y(y + h)} ${f(w * this.k)} ${f(h * this.k)} re W n`);
    fn();
    this.o.push("Q");
  }
  async done(font, title, desc) {
    const enc = new TextEncoder(),
      parts = [],
      off = [];
    let n = 0;
    const put = (b) => {
        const u = typeof b === "string" ? Uint8Array.from(b, (c) => c.charCodeAt(0) & 255) : b;
        parts.push(u);
        n += u.length;
      },
      obj = (i, d, s) => {
        off[i] = n;
        put(i + " 0 obj\n");
        if (s) {
          put(d.replace(/>>$/, `/Length ${s.length}>>`) + "\nstream\n");
          put(s);
          put("\nendstream\nendobj\n");
        } else put(d + "\nendobj\n");
      },
      zip = async (u) =>
        new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
    put("%PDF-1.5\n%\xE2\xE3\xCF\xD3\n");
    const base = 12,
      ims = [];
    for (let i = 0; i < this.im.length; i++) {
      const c = this.im[i],
        w = c.width,
        h = c.height,
        g = c.getContext("2d"),
        o = new Uint8Array((w * 3 + 1) * h);
      let q = 0;
      for (let y = 0; y < h; y += 256) {
        const n = Math.min(256, h - y),
          d = g.getImageData(0, y, w, n).data;
        let s = 0;
        for (let j = 0; j < n; j++) {
          o[q++] = 1;
          let r = 0,
            e = 0,
            b = 0;
          for (let x = 0; x < w; x++, s += 4) {
            const a = d[s],
              k = d[s + 1],
              m = d[s + 2];
            o[q++] = a - r;
            o[q++] = k - e;
            o[q++] = m - b;
            r = a;
            e = k;
            b = m;
          }
        }
      }
      ims.push({ w, h, d: await zip(o) });
    }
    obj(1, "<</Type/Catalog/Pages 2 0 R>>");
    obj(2, "<</Type/Pages/Kids[3 0 R]/Count 1>>");
    obj(
      3,
      `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${f(this.W * this.k)} ${f(this.H * this.k)}]/Contents 4 0 R/Resources<</Font<</FR 5 0 R/FB 8 0 R>>/ExtGState<<${[...this.gs].map(([a, g]) => `/${g}<</ca ${a}/CA ${a}>>`).join("")}>>/XObject<<${ims.map((_, i) => `/I${i} ${base + i} 0 R`).join("")}>>/Shading<<${this.sh
        .map(
          (s, i) =>
            `/S${i}<</ShadingType 2/ColorSpace/DeviceRGB/Coords[0 ${s.y1} 0 ${s.y0}]/Extend[true true]/Function<</FunctionType 3/Domain[0 1]/Bounds[${[...Array(31)].map((_, j) => f((j + 1) / 32)).join(" ")}]/Encode[${"0 1 ".repeat(32).trim()}]/Functions[${s.c
              .slice(1)
              .map((c, j) => `<</FunctionType 2/Domain[0 1]/N 1/C0[${col(s.c[j], "").trim()}]/C1[${col(c, "").trim()}]>>`)
              .join("")}]>>>>`,
        )
        .join("")}>>>>>>`,
    );
    obj(4, "<</Filter/FlateDecode>>", await zip(enc.encode(this.o.join("\n"))));
    let i = 5;
    for (const F of [font.r, font.b]) {
      obj(
        i,
        `<</Type/Font/Subtype/TrueType/BaseFont/${F.name}/FirstChar 32/LastChar 255/Widths[${F.w.join(" ")}]/Encoding/WinAnsiEncoding/FontDescriptor ${i + 1} 0 R>>`,
      );
      obj(
        i + 1,
        `<</Type/FontDescriptor/FontName/${F.name}/Flags 32/FontBBox[${F.box.join(" ")}]/ItalicAngle 0/Ascent ${F.asc}/Descent ${F.desc}/CapHeight ${F.cap}/StemV ${F.stem}/FontFile2 ${i + 2} 0 R>>`,
      );
      const T = Uint8Array.from(atob(F.ttf), (c) => c.charCodeAt(0));
      obj(i + 2, `<</Filter/FlateDecode/Length1 ${T.length}>>`, await zip(T));
      i += 3;
    }
    obj(11, `<</Title${pdfs(title)}/Subject${pdfs(desc.slice(0, 900))}/Creator(KineFigure)>>`);
    ims.forEach((m, j) =>
      obj(
        base + j,
        `<</Type/XObject/Subtype/Image/Width ${m.w}/Height ${m.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors 3/BitsPerComponent 8/Columns ${m.w}>>/Interpolate false>>`,
        m.d,
      ),
    );
    const N = base + ims.length,
      x = n;
    put(`xref\n0 ${N}\n0000000000 65535 f \n`);
    for (let j = 1; j < N; j++) put(String(off[j]).padStart(10, "0") + " 00000 n \n");
    put(`trailer\n<</Size ${N}/Root 1 0 R/Info 11 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(parts, { type: "application/pdf" });
  }
}

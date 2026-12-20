// Small charts for the notebook's live runs, drawn in SVG at the size of their place, so their words stay the size of
// the page's words on a phone as on a laptop. Their colours are the site's (classes in site.css), so both themes hold.
// Two forms: bars in groups (a magnitude by category, named at the left and valued at the tip) and a line over x (one
// series, its axis from zero, its markers optional). A pointer over a chart reads the nearest value out below it; the
// numbers are also in each run's table, so nothing is read by hovering alone.
const NS = "http://www.w3.org/2000/svg";
const node = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};
// clean ticks: 1, 2, 2.5 or 5 times a power of ten, about `n` of them, from 0 to past `max`
export function ticks(max, n = 4) {
  if (!(max > 0)) return [0, 1];
  const raw = max / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw);
  const out = [];
  for (let v = 0; v < max + step * 0.999; v += step) out.push(+v.toPrecision(12));
  return out;
}
const fmt = (v) => (Math.abs(v) >= 1e6 ? `${+(v / 1e6).toFixed(2)}M` : Math.abs(v) >= 1e4 ? `${+(v / 1e3).toFixed(1)}K` : `${+v.toFixed(2)}`);

// bars: groups of { name, note, bars: [{ label, value }] }, valued in `unit`
export function bars(svg, groups, { unit = "", digits = 1 } = {}) {
  const W = Math.max(280, svg.parentElement.clientWidth), LABEL = 64, TIP = 78, BAR = 10, GAP = 4, HEAD = 20, SEP = 12;
  const max = Math.max(1e-9, ...groups.flatMap((g) => g.bars.map((b) => b.value)));
  const x = (v) => LABEL + (v / max) * (W - LABEL - TIP);
  const H = Math.max(40, groups.reduce((h, g) => h + HEAD + g.bars.length * (BAR + GAP) + SEP, 0));
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  let y = 0;
  const hits = [];
  for (const g of groups) {
    svg.append(node("text", { x: 0, y: y + 14, class: "ch-head" }, g.name));
    if (g.note) svg.append(node("text", { x: W, y: y + 14, class: "ch-note", "text-anchor": "end" }, g.note));
    y += HEAD;
    svg.append(node("line", { x1: LABEL, x2: LABEL, y1: y - 2, y2: y + g.bars.length * (BAR + GAP), class: "ch-axis" }));
    for (const b of g.bars) {
      const w = Math.max(2, x(b.value) - LABEL), r = Math.min(4, w / 2, BAR / 2);
      svg.append(node("text", { x: LABEL - 8, y: y + BAR - 1, class: "ch-label", "text-anchor": "end" }, b.label));
      // square at the baseline, the data end rounded
      svg.append(node("path", { class: "ch-bar", d: `M${LABEL} ${y}h${w - r}a${r} ${r} 0 0 1 ${r} ${r}v${BAR - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - r)}z` }));
      svg.append(node("text", { x: LABEL + w + 6, y: y + BAR - 1, class: "ch-value" }, `${b.value.toFixed(digits)}${unit}`));
      hits.push({ y0: y - GAP / 2, y1: y + BAR + GAP / 2, say: `${g.name}, ${b.label}: ${b.value.toFixed(digits)}${unit}` });
      y += BAR + GAP;
    }
    y += SEP;
  }
  return hits;
}

// a line over x: points [x, y], from zero on both axes, with the axes' names, markers where asked, the last value
// written at its end; `cross` draws the line the pointer is nearest
export function line(svg, points, { xName = "", yName = "", yUnit = "", xMax, yMax, markers = false, digits = 2 } = {}) {
  const W = Math.max(280, svg.parentElement.clientWidth), H = 204, L = 46, R = 70, T = 26, B = 34;
  const xm = xMax ?? Math.max(1, ...points.map((p) => p[0])), ym = yMax ?? (points.length ? Math.max(1e-9, ...points.map((p) => p[1])) * 1.15 : 1);
  const xt = ticks(xm, Math.max(2, Math.floor((W - L - R) / 90))), yt = ticks(ym, 4);
  const X = (v) => L + (v / xt.at(-1)) * (W - L - R), Y = (v) => T + (1 - v / yt.at(-1)) * (H - T - B);
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  for (const v of yt) {
    svg.append(node("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: v ? "ch-grid" : "ch-axis" }));
    svg.append(node("text", { x: L - 6, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, fmt(v)));
  }
  for (const v of xt) svg.append(node("text", { x: X(v), y: H - B + 16, class: "ch-tick", "text-anchor": "middle" }, fmt(v)));
  svg.append(node("text", { x: W - R, y: H - 4, class: "ch-name", "text-anchor": "end" }, xName));
  svg.append(node("text", { x: 0, y: 11, class: "ch-name" }, yName));
  if (points.length) {
    svg.append(node("path", { class: "ch-line", d: points.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join("") }));
    if (markers) for (const p of points) svg.append(node("circle", { class: "ch-dot", cx: X(p[0]), cy: Y(p[1]), r: 4 }));
    const e = points.at(-1);
    svg.append(node("text", { x: X(e[0]) + 8, y: Y(e[1]) + 4, class: "ch-value" }, `${e[1].toFixed(digits)}${yUnit}`));
  }
  const cross = node("line", { class: "ch-cross", x1: 0, x2: 0, y1: T, y2: H - B, visibility: "hidden" });
  svg.append(cross);
  return { X, Y, cross, points, near: (px) => points.reduce((b, p) => (Math.abs(X(p[0]) - px) < Math.abs(X(b[0]) - px) ? p : b), points[0]) };
}

// the pointer's reading, written into `out`: for bars the row under it, for a line the nearest point
// (listened for once a chart; each run hands in its own reading)
const readers = new WeakMap();
export function readout(svg, out, get) {
  const had = readers.has(svg);
  readers.set(svg, get);
  if (had) return;
  const at = (e) => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  svg.addEventListener("pointermove", (e) => { const s = readers.get(svg)(...at(e)); out.textContent = s || out.dataset.rest || ""; });
  svg.addEventListener("pointerleave", () => { out.textContent = out.dataset.rest || ""; readers.get(svg)(null, null); });
}

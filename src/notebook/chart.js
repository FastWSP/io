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

// a plane: the polygon that rows a · x ≤ β bound, each row's line faint, and on it one answer of a linear program,
// its objective g as an arrow from 0, the line where g · x is the answer's value, the rows that price it, the corner
// it chose, and the corners chosen so far. Returns the screen point of 0, for the pointer's angle.
export function plane(svg, { rows, corners, seen = [], step = null, priced = [] }) {
  const W = Math.max(280, svg.parentElement.clientWidth), H = Math.min(W, 360), M = 18;
  const xs = [0, ...corners.map((c) => c[0])], ys = [0, ...corners.map((c) => c[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pad = 0.14 * Math.max(x1 - x0, y1 - y0), k = Math.min((W - 2 * M) / (x1 - x0 + 2 * pad), (H - 2 * M) / (y1 - y0 + 2 * pad));
  const cx = W / 2 - k * (x0 + x1) / 2, cy = H / 2 + k * (y0 + y1) / 2;
  const X = (v) => cx + k * v, Y = (v) => cy - k * v;
  // the part of the line a · x = b inside the frame, by its two ends
  const clip = ([a0, a1], b) => {
    const n = a0 * a0 + a1 * a1, p = [(a0 * b) / n, (a1 * b) / n], d = [-a1, a0];
    let lo = -Infinity, hi = Infinity;
    for (const [pi, di, min, max] of [[p[0], d[0], (M - cx) / k, (W - M - cx) / k], [p[1], d[1], (cy - H + M) / k, (cy - M) / k]]) {
      if (Math.abs(di) < 1e-12) { if (pi < min || pi > max) return null; continue; }
      const [t0, t1] = [(min - pi) / di, (max - pi) / di].sort((u, v) => u - v);
      lo = Math.max(lo, t0); hi = Math.min(hi, t1);
    }
    return lo < hi ? [X(p[0] + lo * d[0]), Y(p[1] + lo * d[1]), X(p[0] + hi * d[0]), Y(p[1] + hi * d[1])] : null;
  };
  const seg = (e, cls) => e && svg.append(node("line", { x1: e[0], y1: e[1], x2: e[2], y2: e[3], class: cls }));
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  for (const [a, b] of rows) seg(clip(a, b), "pl-row");
  if (corners.length > 2) svg.append(node("path", { class: "pl-region", d: `${corners.map((c, i) => `${i ? "L" : "M"}${X(c[0]).toFixed(1)} ${Y(c[1]).toFixed(1)}`).join("")}Z` }));
  for (const r of priced) seg(clip(...rows[r]), "pl-priced");
  for (const c of seen) svg.append(node("circle", { class: "pl-seen", cx: X(c[0]), cy: Y(c[1]), r: 3 }));
  svg.append(node("circle", { class: "pl-origin", cx: X(0), cy: Y(0), r: 2.5 }));
  if (step) {
    seg(clip(step.g, step.v), "pl-level");
    const len = 0.3 * Math.min(W, H), n = Math.hypot(...step.g), [ux, uy] = [step.g[0] / n, -step.g[1] / n];
    const [tx, ty] = [X(0) + len * ux, Y(0) + len * uy];
    svg.append(node("line", { x1: X(0), y1: Y(0), x2: tx, y2: ty, class: "pl-g" }));
    svg.append(node("path", { class: "pl-head", d: `M${tx + 9 * ux} ${ty + 9 * uy}L${tx - 4 * uy} ${ty + 4 * ux}L${tx + 4 * uy} ${ty - 4 * ux}Z` }));
    svg.append(node("text", { x: tx + 18 * ux, y: ty + 18 * uy + 4, class: "ch-head", "text-anchor": "middle" }, "g"));
    svg.append(node("circle", { class: "ch-dot", cx: X(step.x[0]), cy: Y(step.x[1]), r: 5 }));
  }
  return [X(0), Y(0)];
}

// a histogram: bins [value, count], one column a whole value, those at least `observed` in the accent and the rest
// muted, the observed value marked by a line; returns each column's span, for the pointer
export function hist(svg, bins, { observed, xName = "", yName = "", yMax } = {}) {
  const W = Math.max(280, svg.parentElement.clientWidth), H = 220, L = 52, R = 16, T = 26, B = 34;
  const lo = Math.min(observed, ...bins.map((b) => b[0])), hi = Math.max(observed, ...bins.map((b) => b[0]));
  const ym = yMax ?? Math.max(1, ...bins.map((b) => b[1])) * 1.1, yt = ticks(ym, 4);
  const n = hi - lo + 1, cw = (W - L - R) / n, X = (v) => L + (v - lo) * cw, Y = (v) => T + (1 - v / yt.at(-1)) * (H - T - B);
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  for (const v of yt) {
    svg.append(node("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: v ? "ch-grid" : "ch-axis" }));
    svg.append(node("text", { x: L - 6, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, fmt(v)));
  }
  const xt = ticks(hi - lo, Math.max(2, Math.floor((W - L - R) / 80)));
  for (const d of xt) if (lo + d <= hi) svg.append(node("text", { x: X(lo + d) + cw / 2, y: H - B + 16, class: "ch-tick", "text-anchor": "middle" }, fmt(lo + d)));
  svg.append(node("text", { x: W - R, y: H - 4, class: "ch-name", "text-anchor": "end" }, xName));
  svg.append(node("text", { x: 0, y: 11, class: "ch-name" }, yName));
  const gap = cw > 6 ? 2 : cw > 3 ? 1 : 0, hits = [];
  for (const [v, c] of bins) {
    const x = X(v) + gap / 2, w = Math.max(1, cw - gap), y = Y(c), h = Y(0) - y;
    if (h > 0) svg.append(node("rect", { x, y, width: w, height: h, rx: Math.min(2, w / 2), class: v >= observed ? "ch-bar" : "ch-bar-muted" }));
    hits.push({ x0: X(v), x1: X(v) + cw, v, c });
  }
  const ox = X(observed) + cw / 2;
  svg.append(node("line", { x1: ox, x2: ox, y1: T - 6, y2: Y(0), class: "ch-mark" }));
  // the label on the side with room for it
  const left = ox + 6 + 7.4 * `observed ${observed}`.length > W;
  svg.append(node("text", { x: left ? ox - 6 : ox + 6, y: T - 2, class: "ch-value", "text-anchor": left ? "end" : "start" }, `observed ${observed}`));
  return hits;
}

// TextTiling's gaps along a text: x the words read, y a gap's score as a share of its scale (a cosine, 0 to 1). The
// scores so far as dots, the smoothed scores as a line once there are any, the two blocks the gap `at` compares as
// bands, each cut as a dashed line from the top, and where a passage of the sample began as a tick under the axis.
// Returns the screen x of each gap, for the pointer.
export function tiles(svg, { words, w, scale, scores, upto = scores.length, smoothed = null, at = null, band = null, cuts = [], starts = [] }) {
  const W = Math.max(280, svg.parentElement.clientWidth), H = 234, L = 40, R = 14, T = 40, B = starts.length ? 44 : 34;
  const xt = ticks(words, Math.max(2, Math.floor((W - L - R) / 80)));
  const X = (v) => L + (v / xt.at(-1)) * (W - L - R), Y = (v) => T + (1 - v) * (H - T - B);
  const gx = (g) => X((g + 1) * w);
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  if (band) {
    svg.append(node("rect", { x: X(band.left[0]), y: T, width: Math.max(0, X(band.left[1]) - X(band.left[0])), height: Y(0) - T, class: "tl-band-l" }));
    svg.append(node("rect", { x: X(band.right[0]), y: T, width: Math.max(0, X(band.right[1]) - X(band.right[0])), height: Y(0) - T, class: "tl-band-r" }));
  }
  for (const v of [0, 0.25, 0.5, 0.75, 1]) {
    svg.append(node("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: v ? "ch-grid" : "ch-axis" }));
    svg.append(node("text", { x: L - 6, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, String(v)));
  }
  for (const v of xt) svg.append(node("text", { x: X(v), y: Y(0) + 16, class: "ch-tick", "text-anchor": "middle" }, fmt(v)));
  svg.append(node("text", { x: W - R, y: H - 4, class: "ch-name", "text-anchor": "end" }, "words read"));
  svg.append(node("text", { x: 0, y: 11, class: "ch-name" }, "the cosine of the blocks either side of each gap"));
  for (const s of starts) if (s > 0) svg.append(node("path", { d: `M${X(s)} ${Y(0) + 20}l-4 7h8z`, class: "tl-start" }));
  if (starts.length > 1) svg.append(node("text", { x: L, y: H - 4, class: "ch-name" }, "▲ where a passage began"));
  if (smoothed) svg.append(node("path", { class: "ch-line", d: smoothed.map((s, g) => `${g ? "L" : "M"}${gx(g).toFixed(1)} ${Y(s / scale).toFixed(1)}`).join("") }));
  for (let g = 0; g < Math.min(upto, scores.length); g++) svg.append(node("circle", { class: g === at ? "ch-dot" : "tl-dot", cx: gx(g), cy: Y(scores[g] / scale), r: g === at ? 4.5 : 3 }));
  for (const g of cuts) {
    svg.append(node("line", { x1: gx(g), x2: gx(g), y1: T - 6, y2: Y(0), class: "ch-mark" }));
    svg.append(node("text", { x: gx(g), y: T - 9, class: "ch-value", "text-anchor": "middle" }, "cut"));
  }
  return scores.map((_, g) => gx(g));
}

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

// bars: groups of { name, note, bars: [{ label, value }] }, valued in `unit`; `label` the room for the bars' names
export function bars(svg, groups, { unit = "", digits = 1, label = 64 } = {}) {
  const W = Math.max(280, svg.parentElement.clientWidth), LABEL = label, TIP = 78, BAR = 10, GAP = 4, HEAD = 20, SEP = 12;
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

// a square of two inputs from 0 to `n`, each whole point a cell coloured by the network's decision there, the second
// input upward; a box over it, grown from `centre` (a cross) and cut short where `cut` says, the point where an
// output is largest on the box (filled) and where it is least (ringed)
export function boxmap(svg, { decisions, n = 15, yes = 1, box = null, cut = null, centre = null, hi = null, lo = null }) {
  const W = Math.round(Math.min(260, Math.max(180, svg.getBoundingClientRect().width || 240))), M = 22, c = (W - M - 6) / (n + 1), H = M + 6 + c * (n + 1);
  const X = (v) => M + (v + 0.5) * c, Y = (v) => 6 + (n - v + 0.5) * c;
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  decisions.forEach((d, i) => { const a = i % (n + 1), b = Math.floor(i / (n + 1)); svg.append(node("rect", { x: X(a) - c / 2 + 0.5, y: Y(b) - c / 2 + 0.5, width: c - 1, height: c - 1, rx: 1.5, class: d === yes ? "bd-yes" : "bd-no" })); });
  for (const v of [0, n]) {
    svg.append(node("text", { x: X(v), y: H - 6, class: "ch-tick", "text-anchor": "middle" }, String(v)));
    svg.append(node("text", { x: M - 6, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, String(v)));
  }
  svg.append(node("text", { x: (X(0) + X(n)) / 2, y: H - 6, class: "ch-name", "text-anchor": "middle" }, "x₁"));
  svg.append(node("text", { x: M - 6, y: (Y(0) + Y(n)) / 2 + 4, class: "ch-name", "text-anchor": "end" }, "x₂"));
  const fx = (t) => { const [p, q = "1"] = String(t).split("/"); return Number(p) / Number(q); };
  // the point the box grows from, a cross
  if (centre) {
    const [x, y] = [X(centre[0]), Y(centre[1])], d = c * 0.32;
    svg.append(node("path", { d: `M${x - d} ${y}H${x + d}M${x} ${y - d}V${y + d}`, class: "bd-centre" }));
  }
  // the box, its edges through the middles of the cells at its ends, each the point it is; an edge the square's own
  // edge cut short is dashed, since the box of that radius would go on past it
  if (box) {
    const [[a0, a1], [b0, b1]] = box.map((r) => r.map(fx)), [[l0, l1], [d0, d1]] = cut || [[false, false], [false, false]];
    const L = X(a0) - 1, R = X(a1) + 1, T = Y(b1) - 1, B = Y(b0) + 1, g = node("g", { class: "bd-box" });
    for (const [x1, y1, x2, y2, side, cuts] of [[L, T, R, T, "top", d1], [R, T, R, B, "right", l1], [L, B, R, B, "bottom", d0], [L, T, L, B, "left", l0]]) {
      g.append(node("line", { x1, y1, x2, y2, class: cuts ? "bd-cut" : "bd-side", "data-side": side }));
    }
    svg.append(g);
  }
  if (lo) svg.append(node("circle", { cx: X(fx(lo[0])), cy: Y(fx(lo[1])), r: 4.5, class: "bd-lo" }));
  if (hi) svg.append(node("circle", { cx: X(fx(hi[0])), cy: Y(fx(hi[1])), r: 4.5, class: "ch-dot" }));
}

// a square of two inputs from 0 to `n`, each whole point a cell shaded by the action a network decides there, the
// second input upward, and crossed where it differs from `own`, what the list itself answers. Returns `at`, the index
// of the cell under a point of the drawing as the pointer reads it, or -1, however the drawing is scaled on the page;
// and `mark`, which rings one cell, or none.
export function actmap(svg, { decisions, own = null, n = 15 }) {
  const W = Math.round(Math.min(280, Math.max(200, svg.getBoundingClientRect().width || 260))), M = 22, c = (W - M - 6) / (n + 1), H = M + 6 + c * (n + 1);
  const X = (v) => M + (v + 0.5) * c, Y = (v) => 6 + (n - v + 0.5) * c;
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  decisions.forEach((d, i) => {
    const a = i % (n + 1), b = Math.floor(i / (n + 1)), x = X(a) - c / 2 + 1, y = Y(b) - c / 2 + 1, e = c - 2;
    // a gap of 2 between cells, so two cells of one action read as two, and two hues never touch
    svg.append(node("rect", { x, y, width: e, height: e, rx: 1.5, class: `rl-a${d}` }));
    if (own && own[i] !== d) svg.append(node("path", { d: `M${x + 1.5} ${y + 1.5}L${x + e - 1.5} ${y + e - 1.5}M${x + e - 1.5} ${y + 1.5}L${x + 1.5} ${y + e - 1.5}`, class: "rl-miss" }));
  });
  for (const v of [0, n]) {
    svg.append(node("text", { x: X(v), y: H - 6, class: "ch-tick", "text-anchor": "middle" }, String(v)));
    svg.append(node("text", { x: M - 6, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, String(v)));
  }
  svg.append(node("text", { x: (X(0) + X(n)) / 2, y: H - 6, class: "ch-name", "text-anchor": "middle" }, "x₁"));
  svg.append(node("text", { x: M - 6, y: (Y(0) + Y(n)) / 2 + 4, class: "ch-name", "text-anchor": "end" }, "x₂"));
  const ring = node("rect", { width: c + 1, height: c + 1, rx: 2.5, class: "rl-cur", visibility: "hidden" });
  svg.append(ring);
  return {
    at: (x, y) => {
      const r = svg.getBoundingClientRect(), u = (x * W) / (r.width || W), v = (y * H) / (r.height || H);
      const a = Math.floor((u - M) / c), b = n - Math.floor((v - 6) / c);
      return a >= 0 && a <= n && b >= 0 && b <= n ? b * (n + 1) + a : -1;
    },
    mark: (k) => {
      if (k < 0) { ring.setAttribute("visibility", "hidden"); return; }
      const a = k % (n + 1), b = Math.floor(k / (n + 1));
      ring.setAttribute("x", X(a) - c / 2 - 0.5); ring.setAttribute("y", Y(b) - c / 2 - 0.5); ring.setAttribute("visibility", "visible");
    },
  };
}

// a van's 512 situations (src/notebook/repair.js), as eight small squares, one a load: in each, fuel from left to right
// and distance from the bottom up, each cell the action decided there, crossed where it is not the rules'; four squares
// to a row on a phone, all eight on a wider screen. `at` gives the situation under a point, `mark` rings one.
export function vanmap(svg, { decisions, own = null, n = 8 }) {
  const W = Math.round(Math.max(280, svg.getBoundingClientRect().width || svg.parentElement.clientWidth));
  const cols = W >= 620 ? n : n / 2, rows = n / cols, M = 16, G = 12, HEAD = 16, FOOT = 16;
  const p = Math.floor((W - M - (cols - 1) * G) / cols), c = p / n, gap = c >= 9 ? 2 : 1.5;
  const H = rows * (HEAD + p) + (rows - 1) * G + FOOT;
  const at0 = (load) => [M + (load % cols) * (p + G), Math.floor(load / cols) * (HEAD + p + G) + HEAD];
  const X = (load, fuel) => at0(load)[0] + fuel * c, Y = (load, dist) => at0(load)[1] + (n - 1 - dist) * c;
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  for (let load = 0; load < n; load++) {
    const [x0, y0] = at0(load);
    svg.append(node("text", { x: x0, y: y0 - 4, class: "ch-label" }, `load ${load}`));
    if (load % cols === 0) for (const d of [0, n - 1]) svg.append(node("text", { x: x0 - 4, y: Y(load, d) + c / 2 + 3.5, class: "ch-tick", "text-anchor": "end" }, String(d)));
  }
  for (const f of [0, n - 1]) svg.append(node("text", { x: X((rows - 1) * cols, f) + c / 2, y: H - 3, class: "ch-tick", "text-anchor": "middle" }, String(f)));
  svg.append(node("text", { x: X((rows - 1) * cols, n / 2), y: H - 3, class: "ch-name", "text-anchor": "middle" }, "fuel →"));
  decisions.forEach((d, k) => {
    const fuel = Math.floor(k / (n * n)), load = Math.floor(k / n) % n, dist = k % n;
    const x = X(load, fuel) + gap / 2, y = Y(load, dist) + gap / 2, e = c - gap;
    svg.append(node("rect", { x, y, width: e, height: e, rx: Math.min(1.5, e / 4), class: `rl-a${d}` }));
    if (own && own[k] !== d) svg.append(node("path", { d: `M${x + 1} ${y + 1}L${x + e - 1} ${y + e - 1}M${x + e - 1} ${y + 1}L${x + 1} ${y + e - 1}`, class: "rl-miss rp-miss" }));
  });
  const ring = node("rect", { width: c + 1, height: c + 1, rx: 2, class: "rl-cur", visibility: "hidden" });
  svg.append(ring);
  return {
    at: (x, y) => {
      const r = svg.getBoundingClientRect(), u = (x * W) / (r.width || W), v = (y * H) / (r.height || H);
      for (let load = 0; load < n; load++) {
        const [x0, y0] = at0(load), fuel = Math.floor((u - x0) / c), up = Math.floor((v - y0) / c);
        if (fuel >= 0 && fuel < n && up >= 0 && up < n) return (fuel * n + load) * n + (n - 1 - up);
      }
      return -1;
    },
    mark: (k) => {
      if (k < 0) { ring.setAttribute("visibility", "hidden"); return; }
      const fuel = Math.floor(k / (n * n)), load = Math.floor(k / n) % n, dist = k % n;
      ring.setAttribute("x", X(load, fuel) - 0.5); ring.setAttribute("y", Y(load, dist) - 0.5); ring.setAttribute("visibility", "visible");
    },
  };
}

// bounds of one output against a box's radius: for each way of bounding, its range at every radius so far as a band,
// the loosest faintest and the exact one in the accent, each named at its right end; `at` marks the radius read out
export function funnel(svg, steps, { top, at = null, kinds }) {
  const W = Math.round(Math.max(280, svg.getBoundingClientRect().width || svg.parentElement.clientWidth)), H = 236, L = 40, R = 104, T = 18, B = 34;
  const fx = (t) => { const [p, q = "1"] = String(t).split("/"); return Number(p) / Number(q); };
  const all = steps.flatMap((s) => kinds.flatMap((k) => s[k.key].map(fx)));
  const yt = ticks(Math.max(1, ...all) * 1.04, 4), ylo = Math.min(0, ...all);
  const X = (r) => L + (r / top) * (W - L - R), Y = (v) => T + (1 - (v - ylo) / (yt.at(-1) - ylo)) * (H - T - B);
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  for (const v of yt) {
    svg.append(node("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: v ? "ch-grid" : "ch-axis" }));
    svg.append(node("text", { x: L - 6, y: Y(v) + 4, class: "ch-tick", "text-anchor": "end" }, fmt(v)));
  }
  // the radius runs to `top` and no further, so no tick past it; at least four, so a phone still reads every 2
  for (const v of ticks(top, Math.max(4, Math.floor((W - L - R) / 70))).filter((v) => v <= top)) svg.append(node("text", { x: X(v), y: H - B + 16, class: "ch-tick", "text-anchor": "middle" }, fmt(v)));
  svg.append(node("text", { x: W - R, y: H - 4, class: "ch-name", "text-anchor": "end" }, "the box's radius"));
  if (!steps.length) return [];
  const labels = [];
  kinds.forEach((k, i) => {
    const hi = steps.map((s) => [X(s.r), Y(fx(s[k.key][1]))]), lo = steps.map((s) => [X(s.r), Y(fx(s[k.key][0]))]);
    const path = (ps) => ps.map((p, j) => `${j ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
    const one = steps.length === 1;
    svg.append(node("path", { class: `bd-band bd-band-${i}`, d: one ? `M${hi[0][0] - 1} ${hi[0][1]}h2V${lo[0][1]}h-2z` : `${path([...hi, ...[...lo].reverse()])}Z` }));
    if (!one) for (const edge of [hi, lo]) svg.append(node("path", { class: `bd-edge bd-edge-${i}`, d: path(edge) }));
    const e = steps.at(-1)[k.key];
    labels.push({ y: Y(fx(e[1])), text: `${k.name} ${e[1]}`, x: X(steps.at(-1).r) });
  });
  // the names at the right end, pushed apart where they would touch
  labels.sort((a, b) => a.y - b.y);
  for (let i = 1; i < labels.length; i++) labels[i].y = Math.max(labels[i].y, labels[i - 1].y + 14);
  for (const l of labels) svg.append(node("text", { x: l.x + 6, y: l.y + 4, class: "ch-value" }, l.text));
  if (at !== null) svg.append(node("line", { x1: X(at), x2: X(at), y1: T, y2: H - B, class: "ch-cross" }));
  return steps.map((s) => X(s.r));
}

// a network drawn: a column for its inputs and one for each layer, named above and its activation below, a unit a dot
// and a weight a line from the unit it reads, its sign its colour and its size its width. A weight of 0 is not drawn,
// but for a unit nobody listens to, whose zeros are dashed. What differs from `prev` (a unit or a layer it lacks, a
// weight it holds otherwise) is lit, and a unit whose bias moved is ringed. Returns each unit's place, for the pointer.
export function netmap(svg, { layers, names, prev = null, prevNames = [] }) {
  const W = Math.round(Math.max(280, svg.getBoundingClientRect().width || svg.parentElement.clientWidth)), H = 272, L = 26, R = 26, T = 24, B = 26;
  const cols = [layers[0][0][0].length, ...layers.map((l) => l[0].length)], most = Math.max(...cols);
  const gap = Math.min(30, (H - T - B) / most), X = (k) => L + (k * (W - L - R)) / (cols.length - 1);
  const Y = (k, i) => (H + T - B) / 2 + (i - (cols[k] - 1) / 2) * gap;
  const val = (t) => { const [p, q = "1"] = String(t).split("/"); return Number(p) / Number(q); };
  const before = Object.fromEntries((prev || []).map((l, k) => [prevNames[k], l]));
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  const lines = node("g"), glow = node("g"), dots = node("g");
  layers.forEach(([Wl, , act], l) => {
    const old = prev ? before[names[l]] : null;
    // unit j of the column before nobody listens to: every unit of this layer gives it weight 0
    const unheard = (j) => l > 0 && Wl.every((r) => val(r[j]) === 0);
    Wl.forEach((row, i) => row.forEach((w, j) => {
      const v = val(w);
      const lit = prev && (!old || i >= old[0].length || j >= old[0][i].length || old[0][i][j] !== w);
      if (v === 0 && !unheard(j)) return;
      const d = `M${X(l).toFixed(1)} ${Y(l, j).toFixed(1)}L${X(l + 1).toFixed(1)} ${Y(l + 1, i).toFixed(1)}`;
      if (lit) glow.append(node("path", { d, class: "gr-glow" }));
      lines.append(node("path", { d, class: v > 0 ? "gr-pos" : v < 0 ? "gr-neg" : "gr-zero", "stroke-width": (0.75 + Math.min(2.25, Math.abs(v) * 0.75)).toFixed(2) }));
    }));
    svg.append(node("text", { x: X(l + 1), y: T - 10, class: "ch-tick", "text-anchor": "middle" }, names[l]));
    svg.append(node("text", { x: X(l + 1), y: H - 8, class: "ch-tick", "text-anchor": "middle" }, act));
  });
  svg.append(node("text", { x: X(0), y: T - 10, class: "ch-tick", "text-anchor": "middle" }, "in"));
  const at = [];
  cols.forEach((n, k) => {
    const old = k && prev ? before[names[k - 1]] : null;
    for (let i = 0; i < n; i++) {
      const fresh = k > 0 && prev && (!old || i >= old[0].length);
      const shifted = !fresh && k > 0 && prev && old[1][i] !== layers[k - 1][1][i];
      dots.append(node("circle", { cx: X(k), cy: Y(k, i), r: 6, class: k === 0 ? "gr-in" : fresh ? "gr-unit gr-fresh" : shifted ? "gr-unit gr-shifted" : "gr-unit" }));
      at.push({ x: X(k), y: Y(k, i), layer: k - 1, unit: i });
    }
  });
  svg.append(glow, lines, dots);
  return at;
}

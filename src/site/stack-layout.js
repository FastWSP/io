// How algorithms stack, laid out: a row a level, the highest at the top, each algorithm a box as wide as its code, and
// a line for each edge of the tree, where a rests on b directly when nothing else a rests on reaches b. One layout for
// the build (tools/site.mjs draws the map under each run with it) and for the page (src/site/stack-explore.js, the
// map on each algorithm's page that a visitor moves through). It touches no DOM.
export const BOX = { CH: 6.6, PAD: 9, GAP: 14, RH: 58, NH: 24, LW: 64 };
export const boxWidth = (code) => Math.round(code.length * BOX.CH + 2 * BOX.PAD);

// what each algorithm rests on, all the way down
export function reacher(by) {
  const reach = new Map();
  const reachOf = (c) => {
    if (!reach.has(c)) { const s = new Set(); for (const r of by[c].rests_on || []) { s.add(r); for (const x of reachOf(r)) s.add(x); } reach.set(c, s); }
    return reach.get(c);
  };
  return reachOf;
}
// what `a` rests on directly: each b it names that no other b' it names reaches
export const direct = (by, reachOf, a) => (by[a].rests_on || []).filter((b) => !(by[a].rests_on || []).some((o) => o !== b && reachOf(o).has(b)));

// `seen`, the algorithms drawn, in the order to start from, and `edges` between them: where each box goes. The widest row
// is packed; every other row is moved, box by box, over the mean of the boxes it joins, kept in order, apart and inside
// the width, sweeping down and up until it settles.
export function layout(by, seen, edges) {
  const { GAP, RH, NH, LW } = BOX, w = boxWidth;
  const top = Math.max(...seen.map((c) => by[c].level)), bottom = Math.min(0, ...seen.map((c) => by[c].level));
  const rows = Array.from({ length: top - bottom + 1 }, (_, k) => seen.filter((c) => by[c].level === top - k));
  const sum = (r) => r.reduce((s, c) => s + w(c), 0) + GAP * (r.length - 1);
  const width = Math.max(...rows.map(sum)), wide = rows.find((r) => sum(r) === width);
  const place = new Map();
  rows.forEach((r, k) => { let x = LW + (width - sum(r)) / 2; for (const c of r) { place.set(c, { x, y: 8 + k * RH, w: w(c) }); x += w(c) + GAP; } });
  const mid = (c) => place.get(c).x + place.get(c).w / 2;
  const near = (c) => edges.filter(([a, b]) => a === c || b === c).map(([a, b]) => (a === c ? b : a));
  for (let pass = 0; pass < 6; pass++) {
    for (const r of pass % 2 ? [...rows].reverse() : rows) {
      if (r === wide) continue;
      const want = new Map(r.map((c) => { const n = near(c); return [c, n.length ? n.reduce((s, x) => s + mid(x), 0) / n.length : mid(c)]; }));
      r.sort((a, b) => want.get(a) - want.get(b));
      let end = LW - GAP;
      for (const c of r) { const p = place.get(c); p.x = Math.max(want.get(c) - p.w / 2, end + GAP); end = p.x + p.w; }
      let over = end - (LW + width);
      for (const c of [...r].reverse()) { if (over <= 0) break; const p = place.get(c); p.x -= over; const prev = r[r.indexOf(c) - 1]; over = prev ? place.get(prev).x + place.get(prev).w + GAP - p.x : 0; }
    }
  }
  const W = LW + width + 8, H = 8 + (top - bottom) * RH + NH + 8;
  // each edge as a curve from the bottom of the upper box to the top of the lower
  const path = ([a, b]) => {
    const p = place.get(a), q = place.get(b), x1 = p.x + p.w / 2, y1 = p.y + NH, x2 = q.x + q.w / 2, y2 = q.y, m = (y1 + y2) / 2;
    return `M${x1.toFixed(1)} ${y1}C${x1.toFixed(1)} ${m} ${x2.toFixed(1)} ${m} ${x2.toFixed(1)} ${y2}`;
  };
  return { rows, top, bottom, place, W, H, path, levelY: (k) => 8 + (top - k) * RH + 16 };
}

// the map with one algorithm in the middle: it, all it rests on, and those resting on it directly, the lowest first,
// at most `most` of them (the rest counted in `more`); `by` in the library's order
export function stackAround(by, most = 10) {
  const order = Object.keys(by), reachOf = reacher(by);
  const down = new Map(order.map((c) => [c, direct(by, reachOf, c)]));
  const up = new Map(order.map((c) => [c, []]));
  for (const [a, bs] of down) for (const b of bs) up.get(b).push(a);
  const around = (c) => {
    const seen = [c];
    for (const x of order) if (reachOf(c).has(x)) seen.push(x);
    const over = up.get(c).slice().sort((a, b) => by[a].level - by[b].level || order.indexOf(a) - order.indexOf(b));
    const shown = over.slice(0, most), all = [...shown, ...seen];
    const edges = all.flatMap((a) => down.get(a).filter((b) => all.includes(b)).map((b) => [a, b]));
    return { all, edges, over: shown, more: over.length - shown.length, under: seen.slice(1) };
  };
  return { around, up, down };
}

// What lights up: the playground's first play (/play/). Words that stand near each other in a sentence are joined;
// from one word, the seed, a walk follows the joins and keeps coming back, and the words it spends its time on are
// the ones that light up around the seed.
//
//   GRAPH-ROWS       the joins as rows: two terms within `window` words of each other in one sentence are joined, as
//                    often as they stand so (every word is counted in the distance, a term or not)
//   GRAPH-PROPAGATE  the walk's first steps from the seed, x = d·x·P + (1 − d)·v, in integers, every floor counted
//   RANK-PAGERANK    where the walk settles, its top k proved in order, or given as groups where two cannot be told apart
//
// It touches no DOM: the Worker runs it, and the page and the site's tests count it again (check).

export const D = ["1/2", "3/4", "17/20", "9/10", "19/20"];
export const WINDOWS = [2, 3, 4, 6, 8];
export const KS = [5, 10, 20];
export const DEFAULTS = { window: 4, d: "17/20", k: 10 };
export const MAX_STEPS = 10000;
// the steps drawn: every one up to 32; past a great many joins, fewer of them, since each is counted from the start
export const stepsFor = (joins) => (joins > 200000 ? [0, 1, 2, 3, 4, 6, 8, 12, 16, 24, 32] : Array.from({ length: 33 }, (_, t) => t));

// what the Worker asks the text's reader to read beside the text: the word to start from
export const asks = (opts) => (opts.seed ? [opts.seed] : []);
// the seed as this text has it: the word asked for where the text has it, or the term the text holds most
export function settle(W, opts) {
  let seed = W.asked[0] ?? -1;
  if (seed < 0) seed = W.count.reduce((best, c, t) => (c > W.count[best] ? t : best), 0);
  return { ...opts, seed };
}

// the joins: for each pair of different terms within `window` words in a sentence, one count each way
export function joins(W, window) {
  const n = W.terms.length, seen = new Map();
  for (let s = 0; s + 1 < W.first.length; s++) {
    for (let i = W.first[s]; i < W.first[s + 1]; i++) {
      const a = W.term[i];
      if (a < 0) continue;
      for (let j = i + 1; j <= i + window && j < W.first[s + 1]; j++) {
        const b = W.term[j];
        if (b < 0 || b === a) continue;
        seen.set(a * n + b, (seen.get(a * n + b) || 0) + 1);
        seen.set(b * n + a, (seen.get(b * n + a) || 0) + 1);
      }
    }
  }
  const from = new Uint32Array(seen.size), to = new Uint32Array(seen.size), count = new Uint32Array(seen.size);
  let e = 0;
  for (const [key, c] of seen) { from[e] = Math.floor(key / n); to[e] = key % n; count[e++] = c; }
  return { from, to, count };
}

// The play: `step(code, fn)` runs each call into fastwsp. Gives the walk's value at every term after each of the
// steps drawn (`frames`, with how far each may be under the true value, `slack`), and where it settles: `estimates`,
// each proved within `radius`; `groups`, the top k in order; `decided`, whether every place among them is. Beside
// them, from the joins alone: `links`, how many terms each term is joined to, and `near`, for the seed and each term
// given, the six it stands with most often, each with how often.
export function run(fw, W, { seed, window = DEFAULTS.window, d = DEFAULTS.d, k = DEFAULTS.k }, step = (code, fn) => fn()) {
  const { Rows, propagate } = fw.ground.graph, { pagerank } = fw.measure.rank;
  const n = W.terms.length;
  if (!n) throw new Error("the text has no word that counts as a term");
  if (!(seed >= 0 && seed < n)) throw new Error("the seed is not a term of the text");
  const j = joins(W, window);
  const rows = step("GRAPH-ROWS", () => new Rows(n, j.from, j.to, j.count));
  try {
    const restart = [[seed, "1"]], ts = stepsFor(j.from.length);
    const frames = [], slack = [];
    for (const t of ts) {
      step("GRAPH-PROPAGATE", () => {
        const p = propagate(rows, restart, d, t);
        frames.push(Float64Array.from(p.scaled, (x) => Number(x) / 2 ** 62));
        slack.push(Number(p.scaledSlack) / 2 ** 62);
        p.free?.();
      });
    }
    const top = Math.min(k, n);
    const r = step("RANK-PAGERANK", () => {
      const pr = pagerank(rows, restart, d, top, MAX_STEPS);
      const out = { steps: pr.steps, radius: pr.radius, estimates: Float64Array.from(pr.estimates), groups: pr.groups.map((g) => [...g]), decided: pr.decided };
      pr.free?.();
      return out;
    });
    const links = new Uint32Array(n), wanted = new Map([seed, ...r.groups.flat()].map((v) => [v, []]));
    for (let e = 0; e < j.from.length; e++) { links[j.from[e]]++; wanted.get(j.from[e])?.push([j.to[e], j.count[e]]); }
    const near = Object.fromEntries([...wanted].map(([v, to]) => [v, to.sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 6)]));
    return { seed, window, d, k: top, nodes: n, joins: j.from.length / 2, bytes: rows.bytes, ts, frames, slack, links, near, ...r };
  } finally {
    rows.free?.();
  }
}

// The play counted again, in plain doubles and with nothing of fastwsp's: the same joins, the same walk. Says whether
// every step drawn is within its slack of this count, whether every estimate is within its proved radius of where
// this count settles, and whether the order given is this count's order (a tie's members in any order). A double's own
// rounding is allowed for: a billionth.
export function check(W, r) {
  const n = W.terms.length, j = joins(W, r.window), [dn, dd] = r.d.split("/").map(Number), d = dn / dd, EPS = 1e-9;
  const total = new Float64Array(n);
  for (let e = 0; e < j.from.length; e++) total[j.from[e]] += j.count[e];
  const walk = (x) => {
    const y = new Float64Array(n);
    for (let e = 0; e < j.from.length; e++) y[j.to[e]] += (d * x[j.from[e]] * j.count[e]) / total[j.from[e]];
    y[r.seed] += 1 - d;
    return y;
  };
  let x = new Float64Array(n), t = 0, frames = true, worst = 0;
  x[r.seed] = 1;
  r.ts.forEach((at, f) => {
    for (; t < at; t++) x = walk(x);
    for (let v = 0; v < n; v++) {
      // each floor counted leaves the value drawn at or under the true one, by at most the slack
      const under = x[v] - r.frames[f][v];
      if (under < -EPS || under > r.slack[f] + EPS) frames = false;
    }
  });
  for (let moved = 1; moved > 1e-17 && t < 100000; t++) {
    const y = walk(x);
    moved = 0;
    for (let v = 0; v < n; v++) moved = Math.max(moved, Math.abs(y[v] - x[v]));
    x = y;
  }
  let estimates = true;
  for (let v = 0; v < n; v++) { const off = Math.abs(x[v] - r.estimates[v]); worst = Math.max(worst, off); if (off > r.radius + EPS) estimates = false; }
  // the order: no term of a later group above one of an earlier group, and no term left out above the last one given
  let order = true, floor = Infinity;
  const given = new Set(r.groups.flat());
  for (const g of r.groups) {
    const hi = Math.max(...g.map((v) => x[v])), lo = Math.min(...g.map((v) => x[v]));
    if (hi > floor + EPS) order = false;
    floor = lo;
  }
  for (let v = 0; v < n; v++) if (!given.has(v) && x[v] > floor + EPS) order = false;
  if (given.size < Math.min(r.k, n)) order = false;
  return { frames, estimates, order, worst, steps: t, settled: x };
}

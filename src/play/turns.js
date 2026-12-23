// Where it turns: the playground's fourth play (/play/turns/). The text is read as one run of words and taken a
// token-sequence of w words at a time. Each gap between two sequences is scored by how alike the words either side
// of it are; where that score falls into a valley deep enough, the text is cut; and the cuts are scored against
// where the text's own paragraphs begin, or where a reader says it turns.
//
//   LEX-TEXTTILING        one score a gap: the cosine of the term counts of the k sequences before it and the k after
//   LEX-TEXTTILING-DEPTH  the scores smoothed, each gap's depth, and the valleys deep enough under a cutoff: the cuts
//   STAT-PK               a probe slid along the text: does one side put a boundary inside it and the other none
//   STAT-WINDOWDIFF       the same probe: do the two sides put as many boundaries inside it
//
// It touches no DOM: the Worker runs it, and the page and the site's tests count it again (check).
import { checkScores, depthStage } from "../notebook/tiling.js";

export const WS = [10, 15, 20, 30];                 // words a token-sequence
export const KS = [3, 6, 10];                       // sequences a block, either side of a gap
export const F = 16;                                // a cosine's fixed point: a score is a whole number of 2^-16
export const WIDTH = 2, ROUNDS = 1, APART = 3;      // one round of smoothing over a gap each side; cuts 3 gaps apart
// the cutoffs: Hearst's two, each from the depths' own mean and deviation, and a depth fixed beforehand
export const CUTOFFS = [
  { id: "liberal", name: "liberal", says: "deeper than the mean depth less one deviation" },
  { id: "conservative", name: "conservative", says: "deeper than the mean depth less half a deviation" },
  { id: "quarter", name: "a quarter", says: "deeper than a quarter of the scale" },
];
// two segmentations that need no reading, to hold the measures against: no cut at all, and a cut at every gap
export const BASES = [{ id: "none", name: "no cut at all" }, { id: "every", name: "a cut at every gap" }];
export const DEFAULTS = { w: 20, k: 6, cut: "liberal" };
export const TURNS_MOST = 400;                      // the most turns a link carries: more than a reader can mark on the text built in
export const LANES = 3;                             // the most words followed along the text at once
// the cutoff as the depth stage takes it
export const cutoffValue = (id) => (id === "quarter" ? String(2 ** (F - 2)) : id);

// the text as the block comparison reads it: each word its term's number, or null for a word that is no term, which
// counts towards its sequence's size and nothing else
export const tokens = (W) => Array.from(W.term, (t) => (t < 0 ? null : t));
// where each of the text's paragraphs after the first begins, in words
export function starts(W) {
  const at = [];
  let s = 0;
  for (const n of W.paragraphs.slice(0, -1)) { s += n; at.push(W.first[s]); }
  return Uint32Array.from(new Set(at.filter((x) => x > 0 && x < W.term.length)));
}
// Pk and WindowDiff count in units, and here a unit is a token-sequence, as the gaps are: a turn at word s is taken at
// the gap nearest it, gap g lying after word (g + 1)·w, a tie going to the later gap. Turns too near either end of
// the text to have a gap are left out, and two that fall at one gap are one.
export function seamsOf(turns, w, units) {
  const gaps = new Set();
  for (const s of turns) { const g = Math.round(s / w) - 1; if (g >= 0 && g < units - 1) gaps.add(g); }
  return Uint32Array.from([...gaps].sort((a, b) => a - b));
}
// the probe: half the reference's mean segment, units/(2(B + 1)) for B boundaries, as the two papers take it; they
// give no rounding and the library takes none, so the play takes the nearest whole number of sequences, a half going up
export const probeOf = (units, seams) => Math.min(units - 1, Math.max(1, Math.round(units / (2 * (seams + 1)))));
// a reader's own turns as the play takes them: whole words inside the text, each once, in order
export function turnsOf(given, n) {
  const kept = new Set();
  for (const x of given || []) { const s = Number(x); if (Number.isInteger(s) && s > 0 && s < n) kept.add(s); }
  return Uint32Array.from([...kept].sort((a, b) => a - b));
}
// an exact text (a whole number, or one over another) as a double, to draw it
export const value = (text) => { const [a, b = "1"] = String(text).split("/"); return Number(a) / Number(b); };

// what the Worker asks the text's reader to read beside the text: the words a link says to follow, each read as the
// text's own words are
export const asks = (opts) => (Array.isArray(opts.follow) ? opts.follow.slice(0, LANES).map(String) : []);
// the options as this text has them: sizes the play offers, and a reader's turns inside the text
export function settle(W, opts) {
  const w = WS.includes(+opts.w) ? +opts.w : DEFAULTS.w, k = KS.includes(+opts.k) ? +opts.k : DEFAULTS.k;
  return { w, k, turns: opts.turns ? turnsOf(opts.turns, W.term.length) : null };
}

// The cuts scored: `part` holds the text's size in words (n) and in sequences (units), the sequence's size (w), where
// its paragraphs begin (starts) and each cutoff's cuts; `turns` a reader's own turns, or null for the paragraphs'.
// Gives the turns taken, the gaps they fall at (seams), the probe, and a row for each cutoff and each of the two
// segmentations that need no reading: its Pk and WindowDiff as exact texts, with the probes and what each counted.
// With no turn to hold the cuts against, or one sequence only, there is nothing to score: rows is null.
export function score(fw, part, turns, step = (code, fn) => fn()) {
  const { segmentProbes } = fw.measure.stat, { units, w } = part;
  const taken = turns ? turnsOf(turns, part.n) : Uint32Array.from(part.starts), seams = seamsOf(taken, w, units);
  const out = { turns: taken, own: !!turns, seams, probe: 0, rows: null };
  if (!seams.length || units < 2) return out;
  const probe = (out.probe = probeOf(units, seams.length)), reference = Array.from(seams);
  const every = Array.from({ length: units - 1 }, (_, g) => g);
  out.rows = [...part.cuts.map((c) => [c.id, Array.from(c.boundaries)]), ["none", []], ["every", every]].map(([id, hypothesis]) => {
    // one pass of the probe counts both measures: the second step reads what the first counted
    let p;
    try {
      const pk = step("STAT-PK", () => { p = segmentProbes(units, reference, hypothesis, probe); return { probes: Number(p.probes), pk: p.pk, pkPenalties: Number(p.pkPenalties) }; });
      const wd = step("STAT-WINDOWDIFF", () => ({ windowDiff: p.windowDiff, windowDiffPenalties: Number(p.windowDiffPenalties) }));
      return { id, cuts: hypothesis.length, ...pk, ...wd };
    } finally {
      p?.free?.();
    }
  });
  return out;
}

// The play: `step(code, fn)` runs each call into fastwsp. Gives the sizes (w words a sequence, k sequences a block,
// f binary places), the text's size (n words, units sequences), each gap's score as a whole number at 2^f (scores),
// the smoothed scores and the depths as exact texts, each cutoff's cuts (the gaps cut at), where the paragraphs begin
// (starts), and the cuts scored (score).
export function run(fw, W, opts, step = (code, fn) => fn()) {
  const { blockScores, tile } = fw.ground.lex;
  const { w = DEFAULTS.w, k = DEFAULTS.k } = opts, n = W.term.length;
  const given = step("LEX-TEXTTILING", () => blockScores(tokens(W), w, k, F));
  const scores = Uint32Array.from(given, Number), units = scores.length + 1, exact = Array.from(given);
  let smoothed = [], depths = [];
  const cuts = CUTOFFS.map(({ id }, i) => {
    if (!scores.length) return { id, boundaries: new Uint32Array(0) };
    return step("LEX-TEXTTILING-DEPTH", () => {
      const t = tile(exact, WIDTH, ROUNDS, cutoffValue(id), APART);
      try {
        // the smoothing and the depths are the same whatever the cutoff: they are read once
        if (!i) { smoothed = Array.from(t.smoothed); depths = Array.from(t.depths); }
        return { id, boundaries: Uint32Array.from(t.boundaries) };
      } finally {
        t.free?.();
      }
    });
  });
  const part = { n, w, units, starts: starts(W), cuts };
  return { w, k, f: F, n, units, scores, smoothed, depths, cuts, starts: part.starts, ...score(fw, part, opts.turns || null, step) };
}
// A part run again: the turns the cuts are held against changed, the cuts did not. `part` is what score takes.
export const again = (fw, part, opts, step) => score(fw, part, opts.turns || null, step);

// ---------------------------------------------------------------- the page's own count
// Each probe of k units, as the two measures judge it: probe i has its ends at units i and i + k, so the gaps between
// them are i to i + k - 1. Pk asks whether one side puts a boundary between the ends and the other none; WindowDiff
// whether the two put as many. Gives, a probe each, how many boundaries each side puts inside it (ref, hyp).
export function probes(units, reference, hypothesis, k) {
  const count = (gaps) => {
    const before = new Uint32Array(units + 1);          // before[i]: the boundaries at gaps under i
    for (const g of gaps) before[g + 1]++;
    for (let i = 1; i <= units; i++) before[i] += before[i - 1];
    return Uint32Array.from({ length: Math.max(0, units - k) }, (_, i) => before[i + k] - before[i]);
  };
  return { ref: count(reference), hyp: count(hypothesis) };
}
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
const over = (a, b) => { const g = gcd(a, b) || 1; return b / g === 1 ? `${a / g}` : `${a / g}/${b / g}`; };
// what the probes count: each measure's penalties and its value, an exact text
export function probeCount(units, reference, hypothesis, k) {
  const { ref, hyp } = probes(units, reference, hypothesis, k);
  let pk = 0, wd = 0;
  for (let i = 0; i < ref.length; i++) { if ((ref[i] > 0) !== (hyp[i] > 0)) pk++; if (ref[i] !== hyp[i]) wd++; }
  return { probes: ref.length, pkPenalties: pk, windowDiffPenalties: wd, pk: over(pk, ref.length), windowDiff: over(wd, ref.length) };
}
// the hypothesis of a row: a cutoff's cuts, none, or every gap
export function cutsOf(r, id) {
  if (id === "none") return [];
  if (id === "every") return Array.from({ length: Math.max(0, r.units - 1) }, (_, g) => g);
  return Array.from(r.cuts.find((c) => c.id === id)?.boundaries || []);
}

// The play counted again, in exact whole numbers and with nothing of fastwsp's. Says whether every gap's score is
// the floor of its cosine at 2^f (scores), whether the smoothing and every depth are what the depth stage's steps
// give (depths), whether each cutoff's cuts are (cuts), and whether the turns fall at the gaps said and every probe
// counts what the two measures say (probes).
export function check(W, r) {
  const n = W.term.length, same = (a, b) => a.length === b.length && Array.from(a).every((x, i) => x === b[i]);
  const exact = Array.from(r.scores, String);
  const scores = n === r.n && r.units === Math.max(1, Math.ceil(n / r.w)) && r.scores.length === r.units - 1 && checkScores(tokens(W), exact, r.w, r.k, r.f).length === 0;
  let depths = true, cuts = r.cuts.length === CUTOFFS.length;
  CUTOFFS.forEach(({ id }, i) => {
    const mine = exact.length ? depthStage(exact, cutoffValue(id), WIDTH, ROUNDS, APART) : { smoothed: [], depths: [], boundaries: [] };
    if (!i && !(same(mine.smoothed, r.smoothed) && same(mine.depths, r.depths))) depths = false;
    if (!(r.cuts[i]?.id === id && same(mine.boundaries, r.cuts[i].boundaries))) cuts = false;
  });
  const begins = starts(W), turns = r.own ? turnsOf(r.turns, n) : begins, seams = seamsOf(turns, r.w, r.units);
  let probed = same(begins, r.starts) && same(turns, r.turns) && same(seams, r.seams);
  if (!seams.length || r.units < 2) probed &&= r.rows === null && r.probe === 0;
  else {
    const k = probeOf(r.units, seams.length), ids = [...CUTOFFS, ...BASES].map((c) => c.id);
    probed &&= r.probe === k && Array.isArray(r.rows) && r.rows.length === ids.length;
    if (probed) ids.forEach((id, i) => {
      const row = r.rows[i], hypothesis = cutsOf(r, id), mine = probeCount(r.units, seams, hypothesis, k);
      if (!(row.id === id && row.cuts === hypothesis.length && row.probes === mine.probes && row.pkPenalties === mine.pkPenalties && row.windowDiffPenalties === mine.windowDiffPenalties && row.pk === mine.pk && row.windowDiff === mine.windowDiff)) probed = false;
    });
  }
  return { scores, depths, cuts, probes: probed };
}

// ---------------------------------------------------------------- what the page shows of a gap
// gap g's two blocks, in words: the k sequences ending at sequence g and the k beginning at g + 1, cut short at
// either end of the text
export function blocksOf(r, g) {
  return { left: [Math.max(0, g - r.k + 1) * r.w, (g + 1) * r.w], right: [(g + 1) * r.w, Math.min(r.n, (g + 1 + r.k) * r.w)] };
}
// the terms of gap g's two blocks: those both hold, and those only one does, each list the commonest first
export function sidesOf(W, r, g) {
  const { left, right } = blocksOf(r, g);
  const count = ([a, b]) => { const m = new Map(); for (let i = a; i < b; i++) if (W.term[i] >= 0) m.set(W.term[i], (m.get(W.term[i]) || 0) + 1); return m; };
  const L = count(left), R = count(right), by = (m) => (a, b) => m.get(b) - m.get(a) || a - b;
  const both = new Map([...L].filter(([t]) => R.has(t)).map(([t, c]) => [t, c + R.get(t)]));
  return {
    both: [...both.keys()].sort(by(both)),
    before: [...L.keys()].filter((t) => !R.has(t)).sort(by(L)),
    after: [...R.keys()].filter((t) => !L.has(t)).sort(by(R)),
  };
}
// The cutoff as a depth, to draw it: the mean of the depths less one deviation, or half of one, or a quarter of the
// scale. The library decides each cut exactly, by squares; this is the same line as a double, for the picture.
export function cutoffDepth(r, id) {
  if (id === "quarter") return 2 ** (r.f - 2);
  const d = r.depths.map(value), n = d.length || 1, mean = d.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(d.reduce((a, x) => a + (x - mean) ** 2, 0) / n);
  return mean - (id === "liberal" ? sd : sd / 2);
}
// the stretch each sequence falls in under some cuts: sequence u is in stretch number (cuts at gaps under u)
export function stretches(units, boundaries) {
  const of = new Uint32Array(units);
  let s = 0, b = 0;
  for (let u = 0; u < units; u++) { while (b < boundaries.length && boundaries[b] < u) { s++; b++; } of[u] = s; }
  return of;
}
// in how many of the stretches under some cuts each term stands
export function spread(W, r, boundaries) {
  const of = stretches(r.units, boundaries), seen = W.terms.map(() => new Set());
  for (let i = 0; i < W.term.length; i++) if (W.term[i] >= 0) seen[W.term[i]].add(of[Math.floor(i / r.w)]);
  return Uint32Array.from(seen, (s) => s.size);
}

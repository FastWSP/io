// Find and score: the playground's second play (/play/find/). The text is cut into passages, a question's words rank
// them, and the ranking is scored against the passages a reader has marked as answering it.
//
//   RANK-BM25               every passage's score for the question's terms, a whole number at 2^F, and their order
//   RANK-PRECISION-AT-K     the share of the first k that are marked, exactly
//   RANK-AVERAGE-PRECISION  the precision at each marked passage, averaged over all that are marked
//   RANK-DCG                the gain cumulated down the ranking, and the same with each rank's gain discounted
//   RANK-NDCG               both over what the best order of the marked passages would give
//
// It touches no DOM: the Worker runs it, and the page and the site's tests count it again (check).
import { SHOWN } from "./words.js";

export const SIZES = [1, 2, 3, 0];                  // sentences a passage; 0, a whole paragraph
export const K1 = ["0", "3/5", "6/5", "2"];         // how much a term's repeats in a passage count
export const B = ["0", "1/4", "1/2", "3/4", "1"];   // how much a passage's length counts against it
export const KS = [3, 5, 10, 20];
export const DEFAULTS = { size: 1, k1: "6/5", b: "3/4", k: 5 };
export const F = 32;                                // BM25's fixed point: a score is a whole number of 2^-32
export const BASE = 2;                              // the base of the discount's logarithm
export const MOST_GAIN = 2;                         // a mark is worth 1, or 2 for a passage that answers best
export const CURVE = 100;                           // the ranks each measure is given at, from the first

const frac = (text) => { const [a, b = "1"] = String(text).split("/"); return Number(a) / Number(b); };

// the passages: where each begins among the sentences, and one more, the number of sentences. A passage never runs
// from one paragraph into the next.
export function passages(W, size) {
  const first = [];
  let s = 0;
  for (const n of W.paragraphs) {
    for (let i = 0; i < n; i += size || n) first.push(s + i);
    s += n;
  }
  first.push(s);
  return Uint32Array.from(first);
}
// each passage as BM25 reads it: its terms, in order (a word that is no term is not counted in its length)
export function documents(W, first) {
  const docs = [];
  for (let p = 0; p + 1 < first.length; p++) {
    const d = [];
    for (let w = W.first[first[p]]; w < W.first[first[p + 1]]; w++) if (W.term[w] >= 0) d.push(W.term[w]);
    docs.push(d);
  }
  return docs;
}
// what each passage is worth: the most any of its sentences is marked (`marks`, a gain a sentence)
export function gainsOf(marks, first) {
  const g = new Uint8Array(first.length - 1);
  if (marks) for (let p = 0; p + 1 < first.length; p++) for (let s = first[p]; s < first[p + 1]; s++) if (marks[s] > g[p]) g[p] = Math.min(MOST_GAIN, marks[s]);
  return g;
}

// what the Worker asks the text's reader to read beside the text: the question
export const asks = (opts) => [opts.question || ""];
// The question as this text has it: each of its words that is a term of the text, as often as it is asked. A text
// just loaded has no question yet (`opts.start`): the play starts from the two terms the text holds most, each as
// it is most often written, and says so in `words`.
export function settle(W, opts) {
  let words = W.phrases[0] || [];
  if (!words.length && opts.start) words = [...W.terms.keys()].sort((a, b) => W.count[b] - W.count[a] || a - b).slice(0, 2).map((t) => [W.shown[t], t]);
  return { ...opts, query: words.filter(([, t]) => t >= 0).map(([, t]) => t), words };
}

// The measures of one ranking: `gains`, each ranked passage's gain, the first rank first. Every one of them at each
// of the first CURVE ranks, the average precision over the whole ranking. With nothing marked, the precision is 0 and
// the measures that divide by what is marked are not defined: null.
export function score(fw, gains, k, step = (code, fn) => fn()) {
  const { precisionAtK, averagePrecision, cumulatedGain, discountedCumulatedGain, normalizedCumulatedGain, normalizedDiscountedCumulatedGain } = fw.measure.rank;
  const g = Array.from(gains), head = g.slice(0, CURVE), base = g.filter((x) => x > 0), relevant = base.length;
  const sides = (d) => ({ lo: Float64Array.from(d.lo), hi: Float64Array.from(d.hi) });
  const precision = step("RANK-PRECISION-AT-K", () => precisionAtK(g, k));
  const precisions = step("RANK-PRECISION-AT-K", () => head.map((_, i) => precisionAtK(head, i + 1)));
  const cg = step("RANK-DCG", () => Array.from(cumulatedGain(head), Number));
  const dcg = step("RANK-DCG", () => sides(discountedCumulatedGain(head, BASE)));
  const out = { k, gains: Uint8Array.from(g), relevant, precision, precisions, cg, dcg, ap: null, ncg: null, ndcg: null };
  if (!relevant) return out;
  out.ap = step("RANK-AVERAGE-PRECISION", () => {
    const a = averagePrecision(g, relevant), iv = a.bounds;
    const said = { exact: a.exact ?? null, lo: iv.lo, hi: iv.hi, over: Number(a.over), retrieved: Number(a.relevantRetrieved) };
    iv.free?.(); a.free?.();
    return said;
  });
  out.ncg = step("RANK-NDCG", () => [...normalizedCumulatedGain(head, base)]);
  out.ndcg = step("RANK-NDCG", () => sides(normalizedDiscountedCumulatedGain(head, base, BASE)));
  return out;
}

// The play: `step(code, fn)` runs each call into fastwsp. `opts.query` the question's terms, `opts.marks` a gain a
// sentence. Gives the passages (`first`), each one's length in terms, the collection's counts (`N` passages, `L`
// terms in all, `holds` passages holding each of the question's `distinct` terms), the passages in order (`order`)
// with their scores as whole numbers at 2^f (`scores`, decimal text), each question term's own part of the first
// passages' scores (`parts`), and the ranking's measures (score).
export function run(fw, W, opts, step = (code, fn) => fn()) {
  const { Collection } = fw.measure.rank;
  const { size = DEFAULTS.size, k1 = DEFAULTS.k1, b = DEFAULTS.b, k = DEFAULTS.k } = opts;
  const query = Array.from(opts.query || []), distinct = [...new Set(query)];
  const first = passages(W, size), docs = documents(W, first), N = docs.length;
  if (!N) throw new Error("the text has no passage");
  const c = new Collection();
  try {
    step("RANK-BM25", () => { for (const d of docs) c.add(d); });
    const ranked = step("RANK-BM25", () => c.rank(query, docs, k1, b, F));
    const order = Uint32Array.from(ranked, (r) => r[0]), scores = ranked.map((r) => r[1]);
    const holds = distinct.map((t) => c.containing(t));
    const parts = step("RANK-BM25", () => Array.from({ length: Math.min(N, SHOWN.passages) }, (_, i) => distinct.map((t) => c.bm25([t], docs[order[i]], k1, b, F))));
    const worth = gainsOf(opts.marks, first);
    return {
      size, k1, b, f: F, first, lengths: Uint32Array.from(docs, (d) => d.length), N, L: c.length, query, distinct, holds, words: opts.words || [], order, scores, parts,
      ...score(fw, Array.from(order, (p) => worth[p]), k, step),
    };
  } finally {
    c.free?.();
  }
}
// A part run again: the marks or k changed, the ranking did not. `part.gains` is each ranked passage's gain.
export const again = (fw, part, opts, step) => score(fw, part.gains, opts.k ?? DEFAULTS.k, step);

// The play counted again, in plain doubles and with nothing of fastwsp's. Says whether every score is within its
// fixed point of the score counted here (at most 3 units of 2^-f a question term under it, never over), whether the
// order given is the order of these scores wherever they differ by more than that (and by place in the text where
// two scores are the same), and whether every measure is what the marks give. A double's own rounding is allowed
// for: a billionth.
export function check(W, r) {
  const first = passages(W, r.size), docs = documents(W, first), N = docs.length, EPS = 1e-9;
  const k1 = frac(r.k1), b = frac(r.b), unit = 2 ** -r.f, slack = 3 * r.query.length * unit;
  const L = docs.reduce((n, d) => n + d.length, 0), avdl = L / N;
  const holds = new Map(r.distinct.map((t) => [t, 0])), often = new Map();
  for (const t of r.query) often.set(t, (often.get(t) || 0) + 1);
  const tfs = docs.map((d) => { const tf = new Map(); for (const t of d) if (holds.has(t)) tf.set(t, (tf.get(t) || 0) + 1); for (const t of tf.keys()) holds.set(t, holds.get(t) + 1); return tf; });
  const real = docs.map((d, p) => {
    let s = 0;
    for (const [t, tf] of tfs[p]) s += often.get(t) * Math.log2((N - holds.get(t) + 0.5) / (holds.get(t) + 0.5)) * tf / (k1 * ((1 - b) + (b * d.length) / avdl) + tf);
    return s;
  });
  let scores = N === r.N && L === r.L && r.order.length === N && r.distinct.every((t, i) => r.holds[i] === holds.get(t)), worst = 0;
  const seen = new Uint8Array(N);
  for (let i = 0; i < r.order.length && scores; i++) {
    const p = r.order[i], given = Number(r.scores[i]) * unit, under = real[p] - given;
    if (p >= N || seen[p]) { scores = false; break; }
    seen[p] = 1;
    worst = Math.max(worst, under);
    if (under < -EPS || under > slack + EPS) scores = false;
  }
  let order = scores;
  for (let i = 1; i < r.order.length && order; i++) {
    if (real[r.order[i]] > real[r.order[i - 1]] + slack + EPS) order = false;
    if (r.scores[i] === r.scores[i - 1] && r.order[i] < r.order[i - 1]) order = false;
    if (BigInt(r.scores[i]) > BigInt(r.scores[i - 1])) order = false;
  }
  // the measures, from the gains in the order given
  const g = Array.from(r.gains), n = Math.min(g.length, CURVE), base = g.filter((x) => x > 0), R = base.length, near = (x, y) => Math.abs(x - y) <= 1e-12;
  const within = (x, side, i) => x >= side.lo[i] - EPS && x <= side.hi[i] + EPS;
  const hits = (upto) => { let h = 0; for (let i = 0; i < upto && i < g.length; i++) h += g[i] > 0; return h; };
  const discount = (i) => (i + 1 < BASE ? 1 : Math.log(i + 1) / Math.log(BASE));     // the rank at place i is i + 1
  let measures = g.length === N && R === r.relevant && near(frac(r.precision), hits(r.k) / r.k) && r.precisions.length === n && r.cg.length === n;
  const ideal = [...base].sort((x, y) => y - x);
  let cg = 0, dcg = 0, icg = 0, idcg = 0, sum = 0, got = 0;
  for (let i = 0; i < g.length; i++) { if (g[i] > 0) { got++; sum += got / (i + 1); } }
  for (let i = 0; i < n && measures; i++) {
    cg += g[i]; dcg += g[i] / discount(i);
    const best = ideal[i] || 0;
    icg += best; idcg += best / discount(i);
    if (!near(frac(r.precisions[i]), hits(i + 1) / (i + 1)) || r.cg[i] !== cg || !within(dcg, r.dcg, i)) measures = false;
    if (R && (!near(frac(r.ncg[i]), cg / icg) || !within(dcg / idcg, r.ndcg, i))) measures = false;
  }
  if (measures && R) {
    const ap = sum / R;
    if (!(ap >= r.ap.lo - EPS && ap <= r.ap.hi + EPS) || r.ap.over !== R || r.ap.retrieved !== R || (r.ap.exact !== null && !near(frac(r.ap.exact), ap))) measures = false;
  }
  if (!R && (r.ap !== null || r.ncg !== null || r.ndcg !== null)) measures = false;
  return { scores, order, measures, worst, real };
}

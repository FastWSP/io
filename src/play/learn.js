// Learn by mistakes: the playground's sixth play (/play/learn/). The text is divided into parts, as Weigh the words
// divides it, and a network of one layer that starts at nought reads its sentences one at a time, in an order drawn
// for them. It gives each sentence to the part whose row sums highest. When that is the wrong part, the sentence's
// words are added to the right part's row and taken from the row it chose: a mistake, and the only way a weight ever
// moves. Pass after pass, until a pass with no mistake or the passes run out.
//
//   SEED-STREAMS       the order the sentences are read in, and the hands they are dealt into for the test: a draw a
//                      sentence from a named stream
//   TEXT-GRAMMAR       the network of noughts the learning starts from, written in the library's grammar
//   REPAIR-PERCEPTRON  the perceptron, on the whole text and on the text without each hand; and the averaged
//                      perceptron, each weight its mean over every sentence of every pass
//   NET-FORWARD        each sentence held out, put through the two networks that never read it
//   DATA-NAIVE-BAYES   the same sentences answered by counting, for comparison
//   STAT-MCNEMAR       whether learning and counting differ on the sentences neither read, by the exact test
//
// It touches no DOM: the Worker runs it, and the page and the site's tests count it again (check).
import { plainDraw } from "./stream.js";
import { PARTS, FOLDS, F, partsOf, parted, log2Fixed } from "./weigh.js";

export { PARTS, FOLDS };
export const ORDERS = 8;                            // the orders offered, each a seed of the stream the sentences are drawn by
export const PASSES = [1, 2, 5, 10, 20];            // the most passes through the text the learning may take
export const STREAM = "play.learn.order";           // the stream an order draws from: a draw a sentence
export const DEFAULTS = { parts: 4, order: 1, passes: 10 };
// The perceptron takes a sentence as one number a term, so a long text is learned from a part of itself: so many of
// its sentences, each part keeping its share, and its commonest terms.
export const MOST = { sentences: 400, terms: 300 };
export const OUT = 255;                             // the hand of a sentence that is not read
// the two networks a run of the perceptron gives: the weights it ends on, and their mean over every sentence read
export const WAYS = [
  { id: "last", name: "the last weights", says: "the weights as the last mistake left them" },
  { id: "mean", name: "the averaged weights", says: "each weight its mean over every sentence of every pass" },
];

// what the Worker asks the text's reader to read beside the text: nothing
export const asks = () => [];
// the options as the play offers them
export function settle(W, opts) {
  const parts = PARTS.includes(+opts.parts) ? +opts.parts : DEFAULTS.parts;
  const order = Number.isInteger(+opts.order) && +opts.order >= 1 && +opts.order <= ORDERS ? +opts.order : DEFAULTS.order;
  const passes = PASSES.includes(+opts.passes) ? +opts.passes : DEFAULTS.passes;
  return { parts, order, passes };
}

// The terms the network has an input for: the text's commonest, the earlier term first where two are as common.
export function colsOf(W) {
  const all = Array.from({ length: W.terms.length }, (_, t) => t).sort((a, b) => W.count[b] - W.count[a] || a - b);
  return Int32Array.from(all.slice(0, MOST.terms));
}
// The sentences read, in the order they are read, and the hand each is dealt into. A sentence's place is its draw
// (`draw(s)`, a whole number under 2^64; the earlier sentence first where two draw alike). A text of more sentences
// than the play reads keeps of each part its share, two at the least, the first by their draws. Each part's sentences
// are dealt in turn as they are read, so every hand holds its share of every part.
export function dealing(n, part, k, draw) {
  const d = Array.from({ length: n }, (_, s) => BigInt.asUintN(64, BigInt(draw(s))));
  const all = Array.from({ length: n }, (_, s) => s).sort((a, b) => (d[a] < d[b] ? -1 : d[a] > d[b] ? 1 : a - b));
  const size = new Array(k).fill(0);
  for (let s = 0; s < n; s++) size[part[s]]++;
  const most = size.map((z) => (n <= MOST.sentences ? z : Math.max(2, Math.floor((MOST.sentences * z) / n))));
  const hand = new Uint8Array(n).fill(OUT), seen = new Array(k).fill(0), taken = [];
  for (const s of all) {
    const c = part[s];
    if (seen[c] >= most[c]) continue;
    hand[s] = seen[c]++ % FOLDS;
    taken.push(s);
  }
  return { taken: Uint32Array.from(taken), hand };
}
// Each sentence read as the network takes it: the inputs that are not nought (c, a column each) and how often the
// term stands in the sentence (v). A sentence not read has none.
export function sparse(W, cols, hand) {
  const col = new Int32Array(W.terms.length).fill(-1);
  cols.forEach((t, i) => { col[t] = i; });
  return Array.from({ length: W.sentences.length }, (_, s) => {
    if (hand[s] === OUT) return null;
    const seen = new Map();
    for (let i = W.first[s]; i < W.first[s + 1]; i++) { const c = W.term[i] >= 0 ? col[W.term[i]] : -1; if (c >= 0) seen.set(c, (seen.get(c) || 0) + 1); }
    return { c: Int32Array.from(seen.keys()), v: Int32Array.from(seen.values()) };
  });
}
// the part whose row sums highest for a sentence, the lowest part of a tie: `w` a part a row of `T` weights, `b` a
// bias a part
export function choose(w, b, k, T, x) {
  let best = 0, top = -Infinity;
  for (let c = 0; c < k; c++) {
    let sum = b[c];
    for (let i = 0; i < x.c.length; i++) sum += w[c * T + x.c[i]] * x.v[i];
    if (sum > top) { top = sum; best = c; }
  }
  return best;
}
// One mistake put on the weights, or taken off them again (`sign` -1): the sentence added to its part's row and taken
// from the chosen part's, and 1 to and from their biases.
export function mend(w, b, T, x, own, chosen, sign = 1) {
  for (let i = 0; i < x.c.length; i++) { w[own * T + x.c[i]] += sign * x.v[i]; w[chosen * T + x.c[i]] -= sign * x.v[i]; }
  b[own] += sign; b[chosen] -= sign;
}

// The perceptron in plain whole numbers: `points` the sentences in the order read, pass after pass from nought. Gives
// the mistakes (pass, place among the points, part chosen), the passes made, whether the last made no mistake, the
// weights it ends on (w, b) and, as sumW and sumB, each weight summed over every sentence of every pass asked for:
// the averaged weights times `passes × points`, which decide as the averages do.
export function learnPlain(X, part, points, k, T, passes) {
  const w = new Int32Array(k * T), b = new Int32Array(k), sumW = new Float64Array(k * T), sumB = new Float64Array(k);
  // a weight is summed when it next moves, and at the end: for as many sentences as it stood still
  const sinceW = new Uint32Array(k * T), sinceB = new Uint32Array(k), whole = passes * points.length;
  const mistakes = [];
  let ran = 0, converged = false, t = 0;
  for (let pass = 0; pass < passes && !converged; pass++) {
    let wrong = 0;
    for (let i = 0; i < points.length; i++) {
      const s = points[i], x = X[s], own = part[s], chosen = choose(w, b, k, T, x);
      if (chosen !== own) {
        wrong++;
        mistakes.push(pass, i, chosen);
        for (const c of [own, chosen]) {
          for (let j = 0; j < x.c.length; j++) { const at = c * T + x.c[j]; sumW[at] += w[at] * (t - sinceW[at]); sinceW[at] = t; }
          sumB[c] += b[c] * (t - sinceB[c]); sinceB[c] = t;
        }
        mend(w, b, T, x, own, chosen);
      }
      t++;
    }
    ran++;
    converged = wrong === 0;
  }
  for (let at = 0; at < k * T; at++) sumW[at] += w[at] * (whole - sinceW[at]);
  for (let c = 0; c < k; c++) sumB[c] += b[c] * (whole - sinceB[c]);
  return { mistakes: Int32Array.from(mistakes), ran, converged, w, b, sumW, sumB };
}
// How many of the sentences read the network has right after each mistake, from none made to all of them: each
// sentence's sums are kept, and a mistake moves two of them by what the sentence shares with the one mistaken.
export function rightAfter(X, part, taken, mistakes, k, T) {
  const N = taken.length, M = mistakes.length / 3, sums = new Float64Array(N * k), right = new Uint32Array(M + 1);
  const count = () => { let n = 0; for (let i = 0; i < N; i++) { let best = 0; for (let c = 1; c < k; c++) if (sums[i * k + c] > sums[i * k + best]) best = c; if (best === part[taken[i]]) n++; } return n; };
  right[0] = count();
  // a sentence's inputs laid out by column, to meet another's
  const row = new Int32Array(T);
  for (let m = 0; m < M; m++) {
    const x = X[taken[mistakes[3 * m + 1]]], own = part[taken[mistakes[3 * m + 1]]], chosen = mistakes[3 * m + 2];
    for (let j = 0; j < x.c.length; j++) row[x.c[j]] = x.v[j];
    for (let i = 0; i < N; i++) {
      const y = X[taken[i]];
      let dot = 1;
      for (let j = 0; j < y.c.length; j++) dot += row[y.c[j]] * y.v[j];
      sums[i * k + own] += dot; sums[i * k + chosen] -= dot;
    }
    for (let j = 0; j < x.c.length; j++) row[x.c[j]] = 0;
    right[m + 1] = count();
  }
  return right;
}

// The play: `step(code, fn)` runs each call into fastwsp. Gives the parts (k of them, where each begins), the terms
// the network has an input for (cols), the sentences read in their order (taken) and each one's hand, the run on all
// of them (mistakes, three numbers each: pass, place among the sentences read, part chosen; ran, the passes made;
// converged; changed, how many weights the mistakes moved; weights and bias, as it ends), how many sentences it has
// right after each mistake (right), and the test: the part each sentence is given by the two networks learned without
// its hand and by counting without it (heldLast, heldMean, heldCounted), and how the two do against counting (tests).
export function run(fw, W, opts, step = (code, fn) => fn()) {
  const { perceptron, averagedPerceptron } = fw.search.repair, { parse } = fw.ground.text, { decide } = fw.ground.net;
  const { NaiveBayesFold } = fw.make.data, { mcnemar } = fw.measure.stat, { Seed } = fw.ground.seed;
  const P = partsOf(W, opts.parts), n = W.sentences.length, k = P.k, cols = colsOf(W), T = cols.length;
  const base = { n, terms: T, all: W.terms.length, asked: opts.parts, order: opts.order, passes: opts.passes, k, by: P.by, starts: P.starts, cols };
  if (!k || !T) return { ...base, k: 0, by: "none", starts: new Uint32Array(0), taken: new Uint32Array(0), hand: new Uint8Array(0), mistakes: new Int32Array(0), ran: 0, converged: false, changed: 0, weights: new Int32Array(0), bias: new Int32Array(0), right: new Uint32Array(0), heldLast: new Int8Array(0), heldMean: new Int8Array(0), heldCounted: new Int8Array(0), counted: null, tests: null };
  const part = parted(P.starts, n);
  const { taken, hand } = step("SEED-STREAMS", () => {
    const seed = new Seed(opts.order);
    try { return dealing(n, part, k, (s) => seed.draw(STREAM, s)); } finally { seed.free?.(); }
  });
  const X = sparse(W, cols, hand);
  // a sentence as the library takes it: a number a term, and as counting takes it: its terms, each as often as it stands
  const dense = new Map(), words = new Map();
  for (const s of taken) {
    const x = X[s], d = new Array(T).fill(0), ws = [];
    for (let i = 0; i < x.c.length; i++) { d[x.c[i]] = x.v[i]; for (let j = 0; j < x.v[i]; j++) ws.push(x.c[i]); }
    dense.set(s, d); words.set(s, ws);
  }
  const point = (s) => [dense.get(s), part[s]];
  const zeros = step("TEXT-GRAMMAR", () => parse(`arch ${T}-${k} linear`));
  try {
    // the run on every sentence read, taken out of the library's memory: its mistakes and the network it ends on
    const whole = step("REPAIR-PERCEPTRON", () => {
      const L = perceptron(zeros, Array.from(taken, point), opts.passes), network = L.network, edit = L.edit;
      try {
        const [rows, b] = network.layers()[0], weights = new Int32Array(k * T);
        rows.forEach((row, c) => { for (let t = 0; t < T; t++) weights[c * T + t] = Number(row[t]); });
        return { mistakes: Int32Array.from(Array.from(L.mistakes).flat(), Number), ran: Number(L.passes), converged: !!L.converged, changed: Number(edit.length), weights, bias: Int32Array.from(b, Number) };
      } finally {
        edit.free?.(); network.free?.(); L.free?.();
      }
    });
    const right = rightAfter(X, part, taken, whole.mistakes, k, T);
    // each hand held out in turn: the two networks learned on the others, and counting on the others, answer it
    const heldLast = new Int8Array(n).fill(-1), heldMean = new Int8Array(n).fill(-1), heldCounted = new Int8Array(n).fill(-1);
    for (let h = 0; h < FOLDS; h++) {
      const out = Array.from(taken).filter((s) => hand[s] === h), rest = Array.from(taken).filter((s) => hand[s] !== h);
      if (!out.length) continue;
      const points = rest.map(point);
      for (const [make, into] of [[perceptron, heldLast], [averagedPerceptron, heldMean]]) {
        const L = step("REPAIR-PERCEPTRON", () => make(zeros, points, opts.passes)), network = L.network;
        try {
          for (const s of out) into[s] = step("NET-FORWARD", () => Number(decide(network, dense.get(s))));
        } finally {
          network.free?.(); L.free?.();
        }
      }
      step("DATA-NAIVE-BAYES", () => {
        const fold = new NaiveBayesFold(T, k);
        try {
          for (const s of rest) fold.add(words.get(s), part[s]);
          for (const s of out) {
            const scores = Array.from(fold.scores(words.get(s), F), Number);
            let best = 0;
            for (let c = 1; c < k; c++) if (scores[c] > scores[best]) best = c;
            heldCounted[s] = best;
          }
        } finally {
          fold.free?.();
        }
      });
    }
    const tally = (held) => { let ok = 0; for (const s of taken) if (held[s] === part[s]) ok++; return { right: ok, wrong: taken.length - ok }; };
    const tests = WAYS.map(({ id }, i) => {
      const held = i ? heldMean : heldLast;
      let wins = 0, losses = 0;
      for (const s of taken) { const a = held[s] === part[s], b = heldCounted[s] === part[s]; if (a && !b) wins++; if (!a && b) losses++; }
      return step("STAT-MCNEMAR", () => {
        const m = mcnemar(wins, losses), bounds = m.bounds;
        try { return { id, ...tally(held), wins, losses, exact: m.exact ?? null, lo: bounds.lo, hi: bounds.hi }; } finally { bounds.free?.(); m.free?.(); }
      });
    });
    return { ...base, taken, hand, ...whole, right, heldLast, heldMean, heldCounted, counted: tally(heldCounted), tests };
  } finally {
    zeros.free?.();
  }
}

// ---------------------------------------------------------------- the page's own count
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
// The exact McNemar test, two-sided, as a fraction in lowest terms: twice the chance that the fewer of `wins` and
// `losses` is that few or fewer among them all, each as likely to be a win as a loss; 1 at the most.
export function mcnemarPlain(wins, losses) {
  const n = BigInt(wins + losses), few = BigInt(Math.min(wins, losses));
  if (n === 0n) return "1";
  let term = 1n, tail = 0n;
  for (let i = 0n; i <= few; i++) { tail += term; term = (term * (n - i)) / (i + 1n); }
  let num = 2n * tail, den = 1n << n;
  if (num >= den) return "1";
  const g = gcd(num, den);
  num /= g; den /= g;
  return den === 1n ? `${num}` : `${num}/${den}`;
}
// a double as the fraction it is: a whole number over a power of two
function exactOf(d) {
  const bits = new BigUint64Array(new Float64Array([d]).buffer)[0], e = Number((bits >> 52n) & 0x7ffn), m = bits & ((1n << 52n) - 1n);
  const num = e ? m | (1n << 52n) : m, shift = (e || 1) - 1075;
  return shift >= 0 ? [num << BigInt(shift), 1n] : [num, 1n << BigInt(-shift)];
}
// whether an exact text (a whole number, or one over another, not negative) lies between two doubles, their ends in
export function within(text, lo, hi) {
  if (!(lo >= 0) || !(hi >= lo) || !Number.isFinite(hi)) return false;
  const [a, b = "1"] = String(text).split("/"), num = BigInt(a), den = BigInt(b), [ln, ld] = exactOf(lo), [hn, hd] = exactOf(hi);
  return ln * den <= num * ld && num * hd <= hn * den;
}
// counting, in plain whole numbers, as Weigh the words counts: each part's logarithms from the sentences given, and
// the part they give a sentence
export function countedPlain(X, part, rest, out, k, T) {
  const of = new Uint32Array(k * T), documents = new Array(k).fill(0), tokens = new Array(k).fill(0);
  for (const s of rest) { const x = X[s], c = part[s]; documents[c]++; for (let i = 0; i < x.c.length; i++) { of[c * T + x.c[i]] += x.v[i]; tokens[c] += x.v[i]; } }
  const kept = Array.from({ length: k }, () => new Map());
  const weight = (c, t) => { const m = of[c * T + t]; let w = kept[c].get(m); if (w === undefined) kept[c].set(m, (w = log2Fixed(1 + m, T + tokens[c]))); return w; };
  const bias = documents.map((d) => log2Fixed(d, rest.length));
  return out.map((s) => {
    const x = X[s];
    let best = 0, top = -Infinity;
    for (let c = 0; c < k; c++) { let sum = bias[c]; for (let i = 0; i < x.c.length; i++) sum += weight(c, x.c[i]) * x.v[i]; if (sum > top) { top = sum; best = c; } }
    return best;
  });
}
// The play counted again, in whole numbers and with nothing of fastwsp's. Says whether the parts, the terms kept, the
// order read and the hands are the text's and the draws' (parts), whether every mistake, the passes, every weight
// and the count of weights moved are the perceptron's (run), whether the sentences right after each mistake are
// counted right (curve), whether each sentence held out is given the part the networks learned without its hand, and
// counting without it, give it (held), and whether the test's sums and the exact test's chance are right (score).
export function check(W, r) {
  const same = (a, b) => a.length === b.length && Array.from(a).every((x, i) => x === b[i]);
  const P = partsOf(W, r.asked), n = W.sentences.length, cols = colsOf(W), T = cols.length;
  if (!P.k || !T) return { parts: r.k === 0 && r.taken.length === 0, run: r.mistakes.length === 0 && r.weights.length === 0, curve: r.right.length === 0, held: r.heldLast.length === 0, score: r.tests === null && r.counted === null };
  const k = P.k, part = parted(P.starts, n), D = dealing(n, part, k, (s) => plainDraw(r.order, STREAM, s));
  const parts = r.k === k && r.by === P.by && r.n === n && r.terms === T && r.all === W.terms.length && same(r.starts, P.starts) && same(r.cols, cols) && same(r.taken, D.taken) && same(r.hand, D.hand);
  const X = sparse(W, cols, D.hand), taken = Array.from(D.taken);
  const whole = learnPlain(X, part, taken, k, T, r.passes);
  let moved = 0;
  for (const v of whole.w) if (v) moved++;
  for (const v of whole.b) if (v) moved++;
  const run = same(r.mistakes, whole.mistakes) && r.ran === whole.ran && r.converged === whole.converged && same(r.weights, whole.w) && same(r.bias, whole.b) && r.changed === moved;
  // the sentences right after each mistake, the slow way: the weights as they stood, every sentence put through them
  let curve = r.right.length === whole.mistakes.length / 3 + 1;
  if (curve) {
    const w = new Int32Array(k * T), b = new Int32Array(k);
    for (let m = 0; curve; m++) {
      let ok = 0;
      for (const s of taken) if (choose(w, b, k, T, X[s]) === part[s]) ok++;
      if (ok !== r.right[m]) curve = false;
      if (m >= whole.mistakes.length / 3) break;
      const s = taken[whole.mistakes[3 * m + 1]];
      mend(w, b, T, X[s], part[s], whole.mistakes[3 * m + 2]);
    }
  }
  const last = new Int8Array(n).fill(-1), mean = new Int8Array(n).fill(-1), counted = new Int8Array(n).fill(-1);
  for (let h = 0; h < FOLDS; h++) {
    const out = taken.filter((s) => D.hand[s] === h), rest = taken.filter((s) => D.hand[s] !== h);
    if (!out.length) continue;
    const L = learnPlain(X, part, rest, k, T, r.passes), by = countedPlain(X, part, rest, out, k, T);
    out.forEach((s, i) => { last[s] = choose(L.w, L.b, k, T, X[s]); mean[s] = choose(L.sumW, L.sumB, k, T, X[s]); counted[s] = by[i]; });
  }
  const held = same(r.heldLast, last) && same(r.heldMean, mean) && same(r.heldCounted, counted);
  const tally = (v) => { let ok = 0; for (const s of taken) if (v[s] === part[s]) ok++; return [ok, taken.length - ok]; };
  let score = Array.isArray(r.tests) && r.tests.length === WAYS.length && !!r.counted && same([r.counted.right, r.counted.wrong], tally(counted));
  if (score) WAYS.forEach(({ id }, i) => {
    const v = i ? mean : last, x = r.tests[i];
    let wins = 0, losses = 0;
    for (const s of taken) { const a = v[s] === part[s], c = counted[s] === part[s]; if (a && !c) wins++; if (!a && c) losses++; }
    const p = mcnemarPlain(wins, losses);
    // the chance is the fraction counted here where the library gives one, and always inside the library's two ends
    if (!(x.id === id && same([x.right, x.wrong], tally(v)) && x.wins === wins && x.losses === losses && (x.exact === null || x.exact === p) && within(p, x.lo, x.hi))) score = false;
  });
  return { parts, run, curve, held, score };
}

// ---------------------------------------------------------------- what the page shows
// the part a sentence of the text is in
export const partAt = (r, s) => { let c = 0; while (c + 1 < r.k && r.starts[c + 1] <= s) c++; return c; };
// mistake m of the run (from 0): the pass it was made in, the sentence mistaken, its part and the part chosen
export const mistakeAt = (r, m) => { const s = r.taken[r.mistakes[3 * m + 1]]; return { pass: r.mistakes[3 * m], place: r.mistakes[3 * m + 1], s, own: partAt(r, s), chosen: r.mistakes[3 * m + 2] }; };
// The weights as they stand after the first `m` mistakes, from a state that stands after some others: the mistakes
// between are put on, or taken off again. A state is { m, w, b }; with none given, it begins at nought.
export function standAt(r, X, m, state = null) {
  const T = r.terms, st = state || { m: 0, w: new Int32Array(r.k * T), b: new Int32Array(r.k) };
  const to = Math.max(0, Math.min(r.mistakes.length / 3, m));
  while (st.m < to) { const e = mistakeAt(r, st.m); mend(st.w, st.b, T, X[e.s], e.own, e.chosen, 1); st.m++; }
  while (st.m > to) { st.m--; const e = mistakeAt(r, st.m); mend(st.w, st.b, T, X[e.s], e.own, e.chosen, -1); }
  return st;
}
// the part each sentence read is given by the weights as they stand (-1 for a sentence not read)
export function givenAt(r, X, st) {
  const to = new Int8Array(r.n).fill(-1);
  for (const s of r.taken) to[s] = choose(st.w, st.b, r.k, r.terms, X[s]);
  return to;
}
// how often each sentence was mistaken over the whole run
export function mistakenOf(r) {
  const times = new Uint16Array(r.n);
  for (let m = 0; m < r.mistakes.length / 3; m++) times[r.taken[r.mistakes[3 * m + 1]]]++;
  return times;
}
// For each column: the part its weight is highest for at the end, and by how much over the next part.
export function leans(r) {
  const T = r.terms, to = new Uint8Array(T), by = new Int32Array(T);
  for (let t = 0; t < T; t++) {
    let best = 0, next = -Infinity;
    for (let c = 1; c < r.k; c++) { const v = r.weights[c * T + t]; if (v > r.weights[best * T + t]) { next = r.weights[best * T + t]; best = c; } else if (v > next) next = v; }
    to[t] = best; by[t] = r.k > 1 ? r.weights[best * T + t] - next : 0;
  }
  return { to, by };
}
// the columns the mistakes moved most, the widest lean first, the commoner term first where two lean as far
export function moved(r, most) {
  const l = leans(r), all = [];
  for (let t = 0; t < r.terms; t++) { let any = false; for (let c = 0; c < r.k; c++) if (r.weights[c * r.terms + t]) any = true; if (any) all.push(t); }
  return all.sort((a, b) => l.by[b] - l.by[a] || a - b).slice(0, most);
}

// Weigh the words: the playground's fifth play (/play/weigh/). The text is divided into parts, each sentence a
// document of its part. Naive Bayes counts which words each part uses and the counts are compiled into a network of
// one layer: a weight for each word towards each part. A sentence is then weighed by adding up its words, and goes to
// the part with the largest sum, or to none where the lead is too thin.
//
//   SEED-STREAMS       how the sentences are dealt into hands for the test: a draw a sentence from a named stream
//   DATA-NAIVE-BAYES   the counts, a fold: each part's sentences and words; compiled to a network, a weight a word a part
//   TEXT-GRAMMAR       the network's weights for one sentence's words, written in the library's grammar and read back
//   NET-FORWARD        that sentence through the network: one score a part
//   NET-REJECT-OPTION  the part that leads, or no answer where its lead is under a margin
//   STAT-SELECTIVE     over every sentence weighed by a network that never read it: how many are answered, and how
//                      many of the answers are wrong
//
// It touches no DOM: the Worker runs it, and the page and the site's tests count it again (check).
import { plainDraw } from "./stream.js";

export const PARTS = [2, 3, 4, 6, 8];               // how many parts the text is divided into
export const F = 16;                                // a logarithm's fixed point: a weight is a whole number of 2^-16 bits
export const FOLDS = 5;                             // each part's sentences are dealt into this many hands, one held out at a time
export const DEALS = 8;                             // the deals offered, each a seed of the stream the hands are dealt by
export const STREAM = "play.weigh.deal";            // the stream a deal draws from: a draw a sentence
// The margins: how far the leading part must lead the next for an answer. A lead is in bits, so a lead of one bit
// says the leading part is twice as likely as the next. Under any margin a lead the rounding could have made is no
// answer: each logarithm is rounded down by under 2 units, so a sentence of n words needs a lead of 2(1 + n) units.
export const MARGINS = [
  { id: "any", bits: 0, name: "any lead", says: "an answer wherever one part leads" },
  { id: "one", bits: 1, name: "1 bit", says: "an answer where the leading part is twice as likely as the next" },
  { id: "two", bits: 2, name: "2 bits", says: "an answer where the leading part is four times as likely as the next" },
  { id: "four", bits: 4, name: "4 bits", says: "an answer where the leading part is sixteen times as likely as the next" },
];
export const DEFAULTS = { parts: 4, margin: "any", deal: 1 };
export const SAY_MOST = 240;                        // the most characters of a sentence typed
export const TOLD_MOST = 40;                        // the most words the weights are shown for

// the margin a sentence of n words (those in the vocabulary) must be led by, in units of 2^-F: more than this
export const marginOf = (id, n) => Math.max(2 * n + 1, (MARGINS.find((m) => m.id === id)?.bits || 0) * 2 ** F);
// an exact text (a whole number, or one over another) as a double, to draw it
export const value = (text) => { const [a, b = "1"] = String(text).split("/"); return Number(a) / Number(b); };

// a sentence as naive Bayes takes it: its words that are terms, each its term's number, once for each time it stands
export function doc(W, s) {
  const out = [];
  for (let i = W.first[s]; i < W.first[s + 1]; i++) if (W.term[i] >= 0) out.push(W.term[i]);
  return out;
}
// The parts: `asked` runs of whole sentences, as even as can be, each cut taken at the paragraph break nearest the
// even place where the text has paragraphs enough and every part keeps two sentences. A part needs two sentences,
// one to count while the other is held out, so a short text has fewer parts than asked, and under four sentences none.
export function partsOf(W, asked) {
  const n = W.sentences.length, k = Math.min(asked, Math.floor(n / 2));
  if (k < 2) return { k: 0, by: "none", starts: new Uint32Array(0) };
  const even = Array.from({ length: k - 1 }, (_, i) => Math.round(((i + 1) * n) / k));
  const ends = [];
  let at = 0;
  for (const p of W.paragraphs.slice(0, -1)) { at += p; ends.push(at); }
  let cuts = null;
  if (ends.length >= k - 1) {
    cuts = [];
    let from = 0;
    for (let i = 0; i < k - 1; i++) {
      // the break nearest the even place, a tie to the earlier, leaving breaks enough for the cuts still to make
      const last = ends.length - (k - 1 - i);
      let best = from;
      for (let j = from + 1; j <= last; j++) if (Math.abs(ends[j] - even[i]) < Math.abs(ends[best] - even[i])) best = j;
      cuts.push(ends[best]);
      from = best + 1;
    }
    const b = [0, ...cuts, n];
    if (b.some((x, i) => i && x - b[i - 1] < 2)) cuts = null;
  }
  return { k, by: cuts ? "paragraphs" : "sentences", starts: Uint32Array.from([0, ...(cuts || even)]) };
}
// each sentence's part
export function parted(starts, n) {
  const part = new Uint8Array(n);
  for (let c = 0; c < starts.length; c++) part.fill(c, starts[c], c + 1 < starts.length ? starts[c + 1] : n);
  return part;
}
// The hand each sentence is dealt into. A part's sentences are put in the order of their draws (`draw(s)`, sentence
// s's draw from the deal's stream, a whole number under 2^64; the earlier sentence first where two draw alike) and
// dealt in turn, so every hand holds its share of every part, and no pattern in the text decides who sits with whom:
// a text that repeats itself every few sentences is dealt as any other.
export function dealt(starts, n, draw) {
  const hand = new Uint8Array(n);
  for (let c = 0; c < starts.length; c++) {
    const end = c + 1 < starts.length ? starts[c + 1] : n, own = [];
    for (let i = starts[c]; i < end; i++) own.push([BigInt.asUintN(64, BigInt(draw(i))), i]);
    own.sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1]));
    own.forEach(([, i], j) => { hand[i] = j % FOLDS; });
  }
  return hand;
}
// The answer the scores give under a margin: the part with the largest score where it leads every other by more
// than the margin, else none (-1). A tie is no answer. `at` is where the sentence's scores begin among `scores`.
export function answer(scores, at, k, margin) {
  let best = 0, next = -Infinity;
  for (let c = 1; c < k; c++) {
    const v = scores[at + c];
    if (v > scores[at + best]) { next = scores[at + best]; best = c; } else if (v > next) next = v;
  }
  return scores[at + best] - next > margin ? best : -1;
}
// by how much the leading part leads the next, in units; and which part leads (the first of a tie)
export function lead(scores, at, k) {
  let best = 0, next = -Infinity;
  for (let c = 1; c < k; c++) {
    const v = scores[at + c];
    if (v > scores[at + best]) { next = scores[at + best]; best = c; } else if (v > next) next = v;
  }
  return { best, by: scores[at + best] - next };
}

// what the Worker asks the text's reader to read beside the text: a sentence typed, read as the text's own words are
export const asks = (opts) => (typeof opts.say === "string" && opts.say.trim() ? [opts.say.slice(0, SAY_MOST)] : []);
// the options as this text has them: a number of parts and a deal the play offers, and a sentence of the text to weigh
export function settle(W, opts) {
  const parts = PARTS.includes(+opts.parts) ? +opts.parts : DEFAULTS.parts, n = W.sentences.length, pick = Number(opts.pick);
  const deal = Number.isInteger(+opts.deal) && +opts.deal >= 1 && +opts.deal <= DEALS ? +opts.deal : DEFAULTS.deal;
  return { parts, deal, pick: Number.isInteger(pick) && pick >= 0 && pick < n ? pick : 0, say: asks(opts).length > 0 };
}

// The network a sentence meets. A sentence of the text (s) meets the one counted without its hand, which never read
// it; a sentence typed (s under 0) meets the one counted on the whole text. Its weights begin at `at`, a part a row.
export function netOf(r, s) {
  if (!(s >= 0)) return { weights: r.weights, bias: r.bias, at: 0 };
  const h = r.hand[s];
  return { weights: r.heldWeights, bias: r.heldBias.subarray(h * r.k, (h + 1) * r.k), at: h * r.k * r.terms };
}
// What one sentence takes of its network: `terms` its distinct terms, `x` how often each stands in it, and for each
// a column of the weights, a part a row. Given as the page holds them, so a sentence can be weighed again without the
// text being read again.
export function partOf(r, terms, s = -1) {
  const seen = new Map(), net = netOf(r, s);
  for (const t of terms) seen.set(t, (seen.get(t) || 0) + 1);
  const ts = [...seen.keys()], k = r.k;
  return {
    k, s, terms: ts, x: ts.map((t) => seen.get(t)), tokens: terms.length,
    bias: Array.from(net.bias), rows: Array.from({ length: k }, (_, c) => ts.map((t) => net.weights[net.at + c * r.terms + t])),
  };
}
// One sentence weighed: the network's weights for its words alone, written in the library's grammar and read back
// (every other word's input is 0 and adds nothing), the sentence put through it, and the answer under each margin.
export function weigh(fw, part, step = (code, fn) => fn()) {
  const { text, net } = fw.ground, { k, tokens } = part;
  // a sentence with no word of the vocabulary still has an input, which is 0: the scores are the parts' own
  const rows = part.terms.length ? part.rows : Array.from({ length: k }, () => [0]), x = part.terms.length ? part.x : [0];
  const written = `arch ${x.length}-${k} linear\nL1.W[:, :] = [${rows.flat().join(", ")}]\nL1.b[:] = [${part.bias.join(", ")}]`;
  const network = step("TEXT-GRAMMAR", () => text.parse(written));
  try {
    const out = step("NET-FORWARD", () => Array.from(net.forward(network, x, "exact"), String));
    const decided = MARGINS.map(({ id }) => step("NET-REJECT-OPTION", () => { const c = net.decideOrAbstain(network, x, String(marginOf(id, tokens))); return c === null || c === undefined ? -1 : Number(c); }));
    return { terms: part.terms, x: part.x, tokens, out, decided };
  } finally {
    network.free?.();
  }
}

// The play: `step(code, fn)` runs each call into fastwsp. Gives the parts (k of them, where each begins, whether cut
// at paragraph breaks), the hand each sentence is dealt into, each part's sentences and words (documents, tokens),
// the network counted on the whole text (weights, a part a row, and bias) and the one counted without each hand
// (heldWeights, heldBias), every sentence's scores from the network that never read it (held), how the answers to
// those do under each margin (rows), and one sentence weighed (view): the sentence typed, or the one picked.
export function run(fw, W, opts, step = (code, fn) => fn()) {
  const { NaiveBayesFold } = fw.make.data, { selective } = fw.measure.stat, { Seed } = fw.ground.seed;
  const P = partsOf(W, opts.parts), n = W.sentences.length, terms = W.terms.length, k = P.k, deal = opts.deal || DEFAULTS.deal;
  const base = { f: F, n, terms, asked: opts.parts, deal, k, by: P.by, starts: P.starts };
  if (!k || !terms) return { ...base, k: 0, by: "none", starts: new Uint32Array(0), hand: new Uint8Array(0), documents: [], tokens: [], weights: new Int32Array(0), bias: new Int32Array(0), heldWeights: new Int32Array(0), heldBias: new Int32Array(0), held: new Float64Array(0), rows: null, view: null };
  const part = parted(P.starts, n);
  const hand = step("SEED-STREAMS", () => {
    const seed = new Seed(deal);
    try { return dealt(P.starts, n, (i) => seed.draw(STREAM, i)); } finally { seed.free?.(); }
  });
  const counted = step("DATA-NAIVE-BAYES", () => {
    const hands = Array.from({ length: FOLDS }, () => new NaiveBayesFold(terms, k)), held = new Float64Array(n * k);
    const weights = new Int32Array(k * terms), heldWeights = new Int32Array(FOLDS * k * terms), heldBias = new Int32Array(FOLDS * k);
    // a fold compiled to its network, the weights and the bias written where they are kept
    const compiled = (fold, into, at, bias, bat) => {
      const network = fold.network(F);
      try {
        const [rows, b] = network.layers()[0];
        rows.forEach((row, c) => { for (let t = 0; t < terms; t++) into[at + c * terms + t] = Number(row[t]); });
        b.forEach((v, c) => { bias[bat + c] = Number(v); });
      } finally {
        network.free?.();
      }
    };
    let all = null;
    try {
      for (let s = 0; s < n; s++) hands[hand[s]].add(doc(W, s), part[s]);
      all = new NaiveBayesFold(terms, k);
      for (const h of hands) all.merge(h);
      const bias = new Int32Array(k);
      compiled(all, weights, 0, bias, 0);
      // each hand held out in turn: its sentences scored by the fold of the other hands, and that fold compiled
      for (let i = 0; i < FOLDS; i++) {
        const rest = new NaiveBayesFold(terms, k);
        try {
          for (let j = 0; j < FOLDS; j++) if (j !== i) rest.merge(hands[j]);
          for (let s = 0; s < n; s++) if (hand[s] === i) rest.scores(doc(W, s), F).forEach((v, c) => { held[s * k + c] = Number(v); });
          compiled(rest, heldWeights, i * k * terms, heldBias, i * k);
        } finally {
          rest.free?.();
        }
      }
      return { documents: Array.from(all.documents, Number), tokens: Array.from(all.tokens, Number), weights, bias, heldWeights, heldBias, held };
    } finally {
      for (const h of hands) h.free?.();
      all?.free?.();
    }
  });
  // the sentence on the scale, weighed first: the test after it asks of every sentence what is asked of this one
  const r = { ...base, hand, ...counted, rows: null, view: null };
  const said = opts.say && W.phrases?.[0] ? W.phrases[0] : null, s = said ? -1 : opts.pick || 0;
  const viewed = said ? said.map(([, t]) => t).filter((t) => t >= 0) : doc(W, s);
  r.view = { s, words: said, ...weigh(fw, partOf(r, viewed, s), step) };
  const key = Array.from(part), sizes = Array.from({ length: n }, (_, i) => doc(W, i).length);
  r.rows = MARGINS.map(({ id }) => step("STAT-SELECTIVE", () => {
    const answers = Array.from({ length: n }, (_, i) => { const c = answer(counted.held, i * k, k, marginOf(id, sizes[i])); return c < 0 ? null : c; });
    const x = selective(answers, key);
    return { id, right: Number(x.right), wrong: Number(x.wrong), asked: Number(x.asked), coverage: x.coverage, risk: x.risk ?? null };
  }));
  return r;
}
// A part run again: another sentence of the text weighed by the network that never read it, as the networks stand.
// `part` is what partOf gives of it.
export const again = (fw, part, opts, step) => ({ view: { s: part.s, words: null, ...weigh(fw, part, step) } });

// ---------------------------------------------------------------- the page's own count
// The binary logarithm of num/den in fixed point with f binary places, by whole numbers alone, as the library states
// it (NUM-LOG2-FIXED): the whole part from the two lengths in bits, then the rest held as a number of 62 binary
// places and squared f times, each squaring cut short, a place being 1 where the square reaches 2.
const bits = (v) => v.toString(2).length;
export function log2Fixed(num, den, f = F) {
  const a = BigInt(num), b = BigInt(den), P = 62n;
  let n = BigInt(bits(a) - bits(b));
  if (!(n >= 0n ? a >= b << n : a << -n >= b)) n -= 1n;
  let y = n <= P ? (a << (P - n)) / b : (a / b) >> (n - P);
  const two = 2n << P;
  let r = n << BigInt(f);
  for (let i = f - 1; i >= 0; i--) {
    y = (y * y) >> P;
    if (y >= two) { y >>= 1n; r += 1n << BigInt(i); }
  }
  return Number(r);
}
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
const over = (a, b) => { const g = gcd(a, b) || 1; return b / g === 1 ? `${a / g}` : `${a / g}/${b / g}`; };
// each part's count of each term over some sentences, with each part's sentences and words
function counts(W, k, part, take) {
  const T = W.terms.length, n = W.sentences.length, of = new Uint32Array(k * T), documents = new Array(k).fill(0), tokens = new Array(k).fill(0);
  for (let s = 0; s < n; s++) if (take(s)) {
    const c = part[s];
    documents[c]++;
    for (let i = W.first[s]; i < W.first[s + 1]; i++) if (W.term[i] >= 0) { of[c * T + W.term[i]]++; tokens[c]++; }
  }
  return { of, documents, tokens };
}
// the weights naive Bayes gives those counts: a logarithm a count met, kept, since most counts are met many times
function model(T, k, c) {
  const all = c.documents.reduce((a, b) => a + b, 0), kept = Array.from({ length: k }, () => new Map());
  return {
    bias: c.documents.map((d) => log2Fixed(d, all)),
    weight(cls, term) {
      const m = c.of[cls * T + term];
      let w = kept[cls].get(m);
      if (w === undefined) kept[cls].set(m, (w = log2Fixed(1 + m, T + c.tokens[cls])));
      return w;
    },
  };
}
// The play counted again, in whole numbers and with nothing of fastwsp's. Says whether the parts are the text's, the
// hands are the deal's draws and each part's sentences and words are counted right (parts), whether every weight and
// bias, of the whole network and of each one held out, is the logarithm naive Bayes gives the counts (weights),
// whether every sentence's scores are those of the counts without its hand (held), whether each margin's answers are
// counted right (score), and whether the sentence in view sums to its scores and is answered as the margins say
// (view). `said` is the sentence typed, as the text's reader read it, where one was.
export function check(W, r, said = null) {
  const same = (a, b) => a.length === b.length && Array.from(a).every((x, i) => x === b[i]);
  const P = partsOf(W, r.asked), n = W.sentences.length, T = W.terms.length;
  if (!P.k || !T) return { parts: r.k === 0 && r.rows === null && r.view === null, weights: r.weights.length === 0 && r.heldWeights.length === 0, held: r.held.length === 0, score: r.rows === null, view: r.view === null };
  const k = P.k, part = parted(P.starts, n), hand = dealt(P.starts, n, (i) => plainDraw(r.deal, STREAM, i));
  const whole = counts(W, k, part, () => true), full = model(T, k, whole);
  const parts = r.k === k && r.by === P.by && r.n === n && r.terms === T && same(r.starts, P.starts) && same(r.hand, hand) && same(r.documents, whole.documents) && same(r.tokens, whole.tokens);
  const weighs = (m, weights, at, bias) => {
    for (let c = 0; c < k; c++) {
      if (bias[c] !== m.bias[c]) return false;
      for (let t = 0; t < T; t++) if (weights[at + c * T + t] !== m.weight(c, t)) return false;
    }
    return true;
  };
  let weights = r.weights.length === k * T && r.bias.length === k && r.heldWeights.length === FOLDS * k * T && r.heldBias.length === FOLDS * k && weighs(full, r.weights, 0, r.bias);
  // each hand held out: the counts without it, its network, and every sentence of it scored by them
  let held = r.held.length === n * k;
  const mine = new Float64Array(n * k), without = [];
  for (let i = 0; i < FOLDS; i++) {
    const m = model(T, k, counts(W, k, part, (s) => hand[s] !== i));
    without.push(m);
    if (weights) weights = weighs(m, r.heldWeights, i * k * T, r.heldBias.subarray(i * k, (i + 1) * k));
    for (let s = 0; s < n; s++) if (hand[s] === i) for (let c = 0; c < k; c++) {
      let sum = m.bias[c];
      for (let j = W.first[s]; j < W.first[s + 1]; j++) if (W.term[j] >= 0) sum += m.weight(c, W.term[j]);
      mine[s * k + c] = sum;
    }
  }
  if (held) for (let i = 0; i < mine.length; i++) if (mine[i] !== r.held[i]) { held = false; break; }
  // the answers under each margin, counted: right, wrong, not answered; the share answered, and the share of those wrong
  let score = Array.isArray(r.rows) && r.rows.length === MARGINS.length;
  if (score) MARGINS.forEach(({ id }, i) => {
    let right = 0, wrong = 0, none = 0;
    for (let s = 0; s < n; s++) {
      const c = answer(mine, s * k, k, marginOf(id, doc(W, s).length));
      if (c < 0) none++; else if (c === part[s]) right++; else wrong++;
    }
    const x = r.rows[i], given = right + wrong;
    if (!(x.id === id && x.right === right && x.wrong === wrong && x.asked === none && x.coverage === over(given, n) && x.risk === (given ? over(wrong, given) : null))) score = false;
  });
  // the sentence in view: its words' weights added to each part's bias are its scores, and the margins answer by them
  const v = r.view;
  let view = !!v && Array.isArray(v.out) && v.out.length === k && v.decided.length === MARGINS.length && (v.s >= 0 ? v.s < n : !!(said || v.words));
  if (view) {
    const words = v.s >= 0 ? doc(W, v.s) : (said || v.words).map(([, t]) => t).filter((t) => t >= 0), m = v.s >= 0 ? without[hand[v.s]] : full;
    const seen = new Map();
    for (const t of words) seen.set(t, (seen.get(t) || 0) + 1);
    const total = Array.from({ length: k }, (_, c) => words.reduce((a, t) => a + m.weight(c, t), m.bias[c]));
    view = same(v.terms, [...seen.keys()]) && same(v.x, [...seen.values()]) && v.tokens === words.length && same(v.out.map(Number), total)
      && MARGINS.every(({ id }, i) => v.decided[i] === answer(total, 0, k, marginOf(id, words.length)));
  }
  return { parts, weights, held, score, view };
}

// ---------------------------------------------------------------- what the page shows
// a weight in bits
export const inBits = (r, units) => units / 2 ** r.f;
// each term's lean in the network counted on the whole text: the part it weighs most towards, and by how many units
// over the next part
export function leans(r) {
  const to = new Uint8Array(r.terms), by = new Float64Array(r.terms);
  for (let t = 0; t < r.terms; t++) {
    let best = 0, next = -Infinity;
    for (let c = 1; c < r.k; c++) {
      const v = r.weights[c * r.terms + t];
      if (v > r.weights[best * r.terms + t]) { next = r.weights[best * r.terms + t]; best = c; } else if (v > next) next = v;
    }
    to[t] = best;
    by[t] = r.weights[best * r.terms + t] - next;
  }
  return { to, by };
}
// the terms that tell the parts apart best: those that lean furthest, the commoner first among equals, then as they
// first stand in the text
export function telling(W, r, most = TOLD_MOST) {
  const { by } = leans(r);
  return Array.from({ length: r.terms }, (_, t) => t).sort((a, b) => by[b] - by[a] || W.count[b] - W.count[a] || a - b).slice(0, most);
}
// how often each of some terms stands in each part: a row a term, in one pass over the text
export function countsOf(W, r, terms) {
  const part = parted(r.starts, r.n), row = new Int32Array(r.terms).fill(-1), of = terms.map(() => new Array(r.k).fill(0));
  terms.forEach((t, i) => { row[t] = i; });
  for (let s = 0; s < r.n; s++) for (let i = W.first[s]; i < W.first[s + 1]; i++) { const t = W.term[i]; if (t >= 0 && row[t] >= 0) of[row[t]][part[s]]++; }
  return of;
}
// A sentence weighed word by word: each part's score after its bias and after each word in turn, in units. `words`
// are the terms of the words in the order they stand, a word that is no term of the text under 0: it adds nothing.
// `s` is the sentence of the text, or under 0 for one typed: it says which network weighs it (netOf).
export function sums(r, words, s = -1) {
  const net = netOf(r, s), steps = [Array.from(net.bias)];
  for (const t of words) steps.push(t >= 0 ? steps[steps.length - 1].map((v, c) => v + net.weights[net.at + c * r.terms + t]) : steps[steps.length - 1]);
  return steps;
}

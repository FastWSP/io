// Ask to guess: the playground's third play (/play/guess/). One passage of the text is hidden, and it is found by
// questions of one kind: does it hold this word? A question is a set of passages, those that hold the word. Its
// answer keeps the passages on the hidden one's side and rules the others out, and what a question is worth is how
// much its answer is expected to tell of which passage is hidden.
//
//   SEED-STREAMS            which passage a game hides: a draw fixed by the game's number alone
//   BITS-SET                the passages that hold a term and the passages still possible, as sets: how many of the
//                           possible hold the term, counted without building a set, and the possible narrowed in place
//   STAT-INFORMATION-GAIN   a question's worth in bits, enclosed, and the best of them chosen exactly, a tie given whole
//
// It touches no DOM: the Worker runs it, and the page and the site's tests count it again (check).
import { passages, SIZES } from "./find.js";

export { SIZES };
export const DEFAULTS = { size: 1, seed: 1 };
export const MOST = 20;                             // the questions of a game: twenty
export const SEEDS = 1_000_000;                     // a game's number is below this
export const STREAM = "play.guess.hidden";          // the stream the hidden passage is drawn from

// The passages that hold each term, the first in the text first: term t's are `into[at[t]]` as far as `into[at[t + 1]]`.
export function holders(W, first) {
  const T = W.terms.length, N = first.length - 1, at = new Uint32Array(T + 1), last = new Int32Array(T).fill(-1);
  const each = (fn) => {
    for (let p = 0; p < N; p++) for (let w = W.first[first[p]]; w < W.first[first[p + 1]]; w++) {
      const t = W.term[w];
      if (t >= 0 && last[t] !== p) { last[t] = p; fn(t, p); }
    }
  };
  each((t) => { at[t + 1]++; });
  for (let t = 0; t < T; t++) at[t + 1] += at[t];
  const into = new Uint32Array(at[T]), next = at.slice(0, T);
  last.fill(-1);
  each((t, p) => { into[next[t]++] = p; });
  return { at, into };
}

// The passage a game hides: the first draw of the game's stream that falls under the largest multiple of N below
// 2^64, taken modulo N, so that every passage is as likely as another. `draw(k)` is draw k of the stream, a BigInt.
export function hiddenOf(draw, N) {
  const n = BigInt(N), limit = ((1n << 64n) / n) * n;
  for (let k = 0; ; k++) {
    const d = BigInt.asUintN(64, draw(k));
    if (d < limit) return { hidden: Number(d % n), draws: k + 1 };
  }
}
// The same draw in plain whole numbers, by the rule the library states for it: SplitMix read at a counter, its mix
// Stafford's thirteenth, and a stream's key the seed with the FNV-1a hash of the stream's name.
const M64 = (1n << 64n) - 1n;
const mix = (z) => { z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & M64; z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & M64; return z ^ (z >> 31n); };
const fnv1a = (name) => { let h = 0xcbf29ce484222325n; for (const b of new TextEncoder().encode(name)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & M64; return h; };
export const plainDraw = (seed, name, k) => mix((mix(BigInt(seed) ^ fnv1a(name)) + BigInt(k + 1) * 0x9e3779b97f4a7c15n) & M64);

// what the Worker asks the text's reader to read beside the text: the words a link asks with
export const asks = (opts) => [opts.ask || ""];
// The game as this text has it: its number, and the questions asked, each a term of the text, each once, no more
// than MOST of them. The page gives them as terms (`asked`); a link gives them as words (`ask`), and a word that
// is no term of the text is no question.
export function settle(W, opts) {
  const size = SIZES.includes(opts.size) ? opts.size : DEFAULTS.size;
  const seed = Number.isInteger(opts.seed) && opts.seed >= 0 && opts.seed < SEEDS ? opts.seed : DEFAULTS.seed;
  const given = Array.isArray(opts.asked) ? opts.asked : (W.phrases[0] || []).map(([, t]) => t);
  const asked = [...new Set(given.filter((t) => Number.isInteger(t) && t >= 0 && t < W.terms.length))].slice(0, MOST);
  return { size, seed, asked };
}

// how many passages are still possible, and how a game has ended: "found", the hidden passage alone is left; "stuck",
// no word tells the passages left apart; "spent", the questions are used up; "" while it goes on
export const left = (r) => r.alive.length;
export const ended = (r) => (left(r) === 1 ? "found" : r.pick < 0 ? "stuck" : r.rounds.length >= MOST ? "spent" : "");
// when each passage was ruled out: the number of the question that did it, from 1, and 0 for a passage still possible
export function outAt(r) {
  const out = new Uint8Array(r.N), holds = new Uint8Array(r.N);
  r.rounds.forEach((x, i) => {
    holds.fill(0);
    for (let j = r.at[x.t]; j < r.at[x.t + 1]; j++) holds[r.into[j]] = 1;
    for (let p = 0; p < r.N; p++) if (!out[p] && holds[p] !== x.answer) out[p] = i + 1;
  });
  return out;
}

// ---------------------------------------------------------------- a game's state, as fastwsp counts it
// A state g: the passages still possible (`alive`, a set, and `n` of them), the terms that split them (`live`), how
// many of the possible hold each term (`yes`), and what the splits are worth (`now`). G is the game: its passages,
// each term's, and the one hidden.

// How many of the possible hold each term that could still split them: each term's passages a set, built, counted
// against the possible and let go, one set at a time, so the module's memory stays flat. A term none of the possible
// holds, or all of them, splits nothing now and never will again, since the possible only fall away: it is counted
// no more.
function count(fw, G, g, step) {
  const { Bits } = fw.ground.bits;
  g.live = step("BITS-SET", () => {
    const next = [];
    for (const t of g.live) {
      const q = new Bits(G.N, G.into.subarray(G.at[t], G.at[t + 1]));
      const a = g.alive.intersectionCount(q);
      q.free?.();
      g.yes[t] = a;
      if (a > 0 && a < g.n) next.push(t);
    }
    return next;
  });
}
// What each split is worth. The terms that split n possible passages a to n − a are all worth the same, so a split
// is counted once. Gives the splits (`a`, the least first), each one's worth in bits enclosed (`lo`, `hi`) and how
// many terms make it (`terms`); the splits worth the most (`best`: one, or the two that mirror each other) and how
// many of the comparisons whole numbers settled (`multiplied`); the term to ask (`pick`: of those that make a best
// split, the one that comes first in the text, or -1 where nothing splits); and how many bits tell n passages apart
// (`bits`, enclosed).
function worth(fw, g, step) {
  const { splitGain, choose } = fw.measure.stat;
  const terms = new Map();
  for (const t of g.live) terms.set(g.yes[t], (terms.get(g.yes[t]) || 0) + 1);
  const a = [...terms.keys()].sort((x, y) => x - y);
  g.now = step("STAT-INFORMATION-GAIN", () => {
    const whole = splitGain([g.n]), gains = a.map((x) => splitGain([x, g.n - x]));
    try {
      const lo = new Float64Array(a.length), hi = new Float64Array(a.length);
      gains.forEach((x, i) => { const iv = x.gain; lo[i] = iv.lo; hi[i] = iv.hi; iv.free?.(); });
      const prior = whole.prior, bits = { lo: prior.lo, hi: prior.hi };
      prior.free?.();
      const c = gains.length ? choose(gains) : undefined, best = c ? Array.from(c.best, (i) => a[i]) : [], multiplied = c ? c.multiplied : 0;
      c?.free?.();
      const pick = best.length ? g.live.find((t) => best.includes(g.yes[t])) : -1;
      return { a: Uint32Array.from(a), lo, hi, terms: Uint32Array.from(a, (x) => terms.get(x)), best, multiplied, pick, bits };
    } finally {
      whole.free?.();
      for (const x of gains) x.free?.();
    }
  });
}
// a game's first state: every passage possible
function open(fw, G, step) {
  const { Bits } = fw.ground.bits, T = G.at.length - 1;
  const g = { alive: step("BITS-SET", () => Bits.full(G.N)), n: G.N, live: Array.from({ length: T }, (_, t) => t), yes: new Uint32Array(T), now: null };
  count(fw, G, g, step);
  worth(fw, g, step);
  return g;
}
// One question asked: does the hidden passage hold term t? The passages on the other side of the answer are possible
// no more, and the state is counted again. Gives the round: the term, how many were possible and how many of them
// held it, the answer, how many are left, what the question was worth then, what the best was worth then (`blo`,
// `bhi`), and whether this one was as good as the best (`tied`).
function put(fw, G, g, t, step) {
  const { Bits } = fw.ground.bits, was = g.now, n = g.n;
  const [yes, answer] = step("BITS-SET", () => {
    const q = new Bits(G.N, G.into.subarray(G.at[t], G.at[t + 1]));
    try {
      const a = g.alive.intersectionCount(q), holds = q.contains(G.hidden);
      if (holds) g.alive.intersectWith(q);
      else g.alive.differenceWith(q);
      g.n = g.alive.count;
      return [a, holds ? 1 : 0];
    } finally {
      q.free?.();
    }
  });
  count(fw, G, g, step);
  worth(fw, g, step);
  const i = was.a.indexOf(yes), b = was.best.length ? was.a.indexOf(was.best[0]) : -1;
  return { t, n, yes, answer, left: g.n, lo: i < 0 ? 0 : was.lo[i], hi: i < 0 ? 0 : was.hi[i], blo: b < 0 ? 0 : was.lo[b], bhi: b < 0 ? 0 : was.hi[b], tied: was.best.includes(yes) };
}
// a state as the page takes it: the possible passages, the first in the text first; how many of them hold each term
// (a term counted no more is held by none of them or by all); and what the splits are worth
function said(g) {
  const yes = g.yes.slice(), live = new Uint8Array(yes.length);
  for (const t of g.live) live[t] = 1;
  for (let t = 0; t < yes.length; t++) if (!live[t] && yes[t] > 0) yes[t] = g.n;
  const { a, lo, hi, terms, best, multiplied, pick } = g.now;
  return { alive: g.alive.members, yes, splits: { a, lo, hi, terms }, best, multiplied, pick };
}

// The play: `step(code, fn)` runs each call into fastwsp. `opts` as settle gives them. Gives the game (`size`, `seed`,
// the passage `hidden` and how many `draws` it took, the passages `first`, `N` of them, each term's passages `at` and
// `into`), the questions asked (`asked`, their `rounds`, and `bits`: how many bits were still to find before the
// first and after each), the state now (said), and fastwsp's own game: its best question every time from the start,
// for the same hidden passage (`line`, `lineBits`), as far as MOST questions.
export function run(fw, W, opts, step = (code, fn) => fn()) {
  const { Seed } = fw.ground.seed;
  const { size, seed } = opts;
  const first = passages(W, size), N = first.length - 1;
  if (!N) throw new Error("the text has no passage");
  const { at, into } = holders(W, first);
  const { hidden, draws } = step("SEED-STREAMS", () => {
    const s = new Seed(seed);
    try { return hiddenOf((k) => s.draw(STREAM, k), N); } finally { s.free?.(); }
  });
  const G = { N, at, into, hidden }, g = open(fw, G, step);
  let own = null;                                   // where fastwsp's own questions part from those asked
  try {
    const rounds = [], bits = [g.now.bits];
    for (const t of opts.asked || []) {
      if (g.n === 1) break;                         // found: no question is left to ask
      if (!own && t !== g.now.pick) own = { ...g, alive: g.alive.copy(), yes: g.yes.slice(), from: rounds.length };
      rounds.push(put(fw, G, g, t, step));
      bits.push(g.now.bits);
    }
    const now = said(g);
    // fastwsp's own game is the game asked as far as each question asked was its own, and goes on from there
    const o = own || g, line = rounds.slice(0, own ? own.from : rounds.length), lineBits = bits.slice(0, line.length + 1);
    while (o.n > 1 && o.now.pick >= 0 && line.length < MOST) { line.push(put(fw, G, o, o.now.pick, step)); lineBits.push(o.now.bits); }
    return { size, seed, draws, hidden, first, N, at, into, asked: rounds.map((x) => x.t), rounds, bits, ...now, line, lineBits };
  } finally {
    g.alive.free?.();
    own?.alive.free?.();
  }
}
// A part run again: more questions asked of the game as it stands. `part` is the game as run gave it and `part.ask`
// the terms to ask now, in order. fastwsp's own game stands as it was.
export function again(fw, part, opts, step = (code, fn) => fn()) {
  const { Bits } = fw.ground.bits;
  const G = { N: part.N, at: part.at, into: part.into, hidden: part.hidden }, n = part.alive.length, T = part.at.length - 1;
  const live = [];
  for (let t = 0; t < T; t++) if (part.yes[t] > 0 && part.yes[t] < n) live.push(t);
  const g = {
    alive: step("BITS-SET", () => new Bits(G.N, part.alive)), n, live, yes: Uint32Array.from(part.yes),
    now: { ...part.splits, best: part.best, multiplied: part.multiplied, pick: part.pick, bits: part.bits[part.bits.length - 1] },
  };
  try {
    const rounds = [...part.rounds], bits = [...part.bits];
    for (const t of part.ask || []) {
      if (g.n === 1 || rounds.length >= MOST || rounds.some((x) => x.t === t) || !(t >= 0 && t < T)) continue;
      rounds.push(put(fw, G, g, t, step));
      bits.push(g.now.bits);
    }
    return { asked: rounds.map((x) => x.t), rounds, bits, ...said(g) };
  } finally {
    g.alive.free?.();
  }
}

// The play counted again, in plain numbers and with nothing of fastwsp's: no set, no logarithm of its own. Says
// whether the passage hidden is the one the game's number draws (`draw`); whether every count is what the text gives,
// each term's passages, the possible after every answer and how many of them hold each term (`counts`); whether every
// worth lies within its enclosure (`gains`); whether the best split each time is the one nearest half, with every
// split as near given beside it (`choice`); and whether fastwsp's own game asks that best question every time, the
// first of them in the text, and stops where it should (`line`). A double's own rounding is allowed for: a billionth.
export function check(W, r) {
  const EPS = 1e-9, first = passages(W, r.size), N = first.length - 1, T = W.terms.length, H = holders(W, first);
  const same = (x, y) => x.length === y.length && x.every((v, i) => v === y[i]);
  const within = (x, lo, hi) => x >= lo - EPS && x <= hi + EPS;
  // what a split of n into a and n − a tells, in bits
  const h2 = (a, n) => { const p = a / n; return a <= 0 || a >= n ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p)); };
  const drawn = hiddenOf((k) => plainDraw(r.seed, STREAM, k), N);
  const draw = N === r.N && drawn.hidden === r.hidden && drawn.draws === r.draws;
  const sets = N === r.N && same(first, r.first) && same(H.at, r.at) && same(H.into, r.into);
  if (!sets) return { draw, counts: false, gains: false, choice: false, line: false };
  const holds = new Uint8Array(N), hides = (t) => { for (let j = H.at[t]; j < H.at[t + 1]; j++) if (H.into[j] === r.hidden) return 1; return 0; };
  // a state: how many of the possible hold each term, how near half the best split comes, and the first term that makes it
  const tally = (g) => {
    const yes = new Uint32Array(T);
    let most = 0, pick = -1;
    for (let t = 0; t < T; t++) {
      for (let j = H.at[t]; j < H.at[t + 1]; j++) yes[t] += g.alive[H.into[j]];
      const m = Math.min(yes[t], g.n - yes[t]);
      if (m > most) { most = m; pick = t; }
    }
    return { yes, most, pick };
  };
  // a list of rounds followed from the first state: what it leaves, and whether its counts, its worths and its
  // choices hold; `own`, whether each question must be the state's own best
  const follow = (rounds, bits, own) => {
    const g = { alive: new Uint8Array(N).fill(1), n: N }, seen = new Set();
    let counts = bits.length === rounds.length + 1 && rounds.length <= MOST, gains = counts, choice = true, tl = tally(g);
    for (let i = 0; i < rounds.length && counts; i++) {
      const x = rounds[i], t = x.t;
      if (!(t >= 0 && t < T) || seen.has(t) || g.n < 2) { counts = false; break; }
      seen.add(t);
      const answer = hides(t), near = Math.min(tl.yes[t], g.n - tl.yes[t]);
      counts = x.n === g.n && x.yes === tl.yes[t] && x.answer === answer;
      gains &&= within(Math.log2(g.n), bits[i].lo, bits[i].hi) && within(h2(tl.yes[t], g.n), x.lo, x.hi) && within(h2(tl.most, g.n), x.blo, x.bhi);
      choice &&= x.tied === (tl.most > 0 && near === tl.most) && (!own || t === tl.pick);
      holds.fill(0);
      for (let j = H.at[t]; j < H.at[t + 1]; j++) holds[H.into[j]] = 1;
      g.n = 0;
      for (let p = 0; p < N; p++) { if (holds[p] !== answer) g.alive[p] = 0; g.n += g.alive[p]; }
      counts &&= x.left === g.n && g.alive[r.hidden] === 1;
      tl = tally(g);
    }
    gains &&= counts && within(Math.log2(g.n), bits[rounds.length].lo, bits[rounds.length].hi);
    return { g, tl, counts, gains, choice: choice && counts };
  };
  // the game asked, and the state it stands in
  const game = follow(r.rounds, r.bits, false), { g, tl } = game;
  let { counts, gains, choice } = game;
  counts &&= same(r.asked, r.rounds.map((x) => x.t));
  if (counts) {
    const alive = [], splits = new Map();
    for (let p = 0; p < N; p++) if (g.alive[p]) alive.push(p);
    for (let t = 0; t < T; t++) if (tl.yes[t] > 0 && tl.yes[t] < g.n) splits.set(tl.yes[t], (splits.get(tl.yes[t]) || 0) + 1);
    const a = [...splits.keys()].sort((x, y) => x - y);
    counts = same(alive, r.alive) && same(tl.yes, r.yes) && same(a, r.splits.a) && same(a.map((x) => splits.get(x)), r.splits.terms);
    gains &&= counts && r.splits.lo.length === a.length && r.splits.hi.length === a.length && a.every((x, i) => within(h2(x, g.n), r.splits.lo[i], r.splits.hi[i]));
    choice &&= counts && tl.pick === r.pick && same(a.filter((x) => tl.most > 0 && Math.min(x, g.n - x) === tl.most), [...r.best].sort((x, y) => x - y));
  }
  // fastwsp's own game: its best question every time, as far as one passage, a state nothing splits, or MOST questions
  const own = follow(r.line, r.lineBits, true);
  const line = own.counts && own.gains && own.choice && (own.g.n === 1 || own.tl.pick < 0 || r.line.length === MOST);
  return { draw, counts, gains: gains && counts, choice: choice && counts, line };
}

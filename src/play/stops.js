// Where it stops: the playground's ninth play (/play/stops/). A full stop ends a sentence, unless it only closes an
// abbreviation; and which words are abbreviations is not something fastwsp knows, since it holds no language. The play
// takes the list out of the splitter's rules, learns one from the text's own counts by the first stage of Punkt, and
// cuts the text again with what it learnt. It reads the text piece by piece and keeps the list as it stood at each
// step, so a reader can watch a word become an abbreviation, and stop being one.
//
//   LEX-SPLIT   the text cut into sentences four times: with no list of abbreviations (the finest cut: its pieces),
//               with every type learnt at any step and the list delivered (which shows what each type holds
//               together), with the list as it stands at the end, and with that list and the delivered one
//   LEX-PUNKT   the counts of every type, folded piece by piece: at each step its score, enclosed, and what the
//               score says of it against the threshold
//
// It touches no DOM: the Worker runs it, and the page and the site's tests count it again (check).

export const STEPS = 64;                            // the most steps a text is read in
export const CELLS = 96000;                         // about the most scores kept, a step a candidate: fewer steps where there are many candidates
export const LEAST = 4;                             // but never fewer steps than these, where the text has as many pieces
export const THRESHOLDS = ["1/20", "1/10", "3/10", "1", "3"];   // the thresholds offered: 3/10 is the paper's
export const ALTERNATIVE = "99/100";                // the chance that a full stop follows an abbreviation: the paper's
export const DEFAULTS = { threshold: "3/10" };
export const NOT_YET = 0, ORDINARY = 1, UNDECIDED = 2, ABBREVIATION = 3;   // what a step says of a type
const VERDICT = { ordinary: ORDINARY, undecided: UNDECIDED, abbreviation: ABBREVIATION };

// a space, as the library's rules take one (Unicode's White_Space), which is not quite a regular expression's \s
const SPACE = "\\u0009-\\u000D\\u0020\\u0085\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000";
const SPACES = new RegExp(`[${SPACE}]+`, "gu"), IS_SPACE = new RegExp(`^[${SPACE}]$`, "u");
// a letter or a numeral of any script, as the library takes one
const ALNUM = /^[\p{Alphabetic}\p{N}]$/u;
// a text lower-cased a character at a time, as the library lower-cases: a character's lower case never depends on
// its neighbours
export const lower = (text) => Array.from(text, (ch) => ch.toLowerCase()).join("");
// how many characters of a text are not spaces: two cuts of one text are laid against each other by these
const inked = (text) => text.replace(SPACES, "").length;

// The splitter's rules as this play needs them: its full stop (the first terminator), its terminators, closers and
// openers, and the abbreviations it was delivered with.
export function listsOf(rules) {
  const of = (name) => { const l = rules.split("\n").find((x) => x === name || x.startsWith(`${name} `)); return l ? l.slice(name.length).trim().split(/ +/).filter(Boolean) : []; };
  const terminators = of("terminators");
  return { stop: terminators[0], terminators, closers: of("closers"), openers: of("openers"), abbreviations: of("abbreviations") };
}
// the same rules with the list of abbreviations taken out
export const bared = (rules) => rules.split("\n").map((l) => (l === "abbreviations" || l.startsWith("abbreviations ") ? "abbreviations" : l)).join("\n");

// A token's core by Punkt's rule as the library reads it: from its first letter or numeral to its last, lower-cased,
// and how many full stops follow that last one directly. Null for a token that holds neither.
export function coreOf(token, stop) {
  const cs = Array.from(token);
  let first = -1, last = -1;
  cs.forEach((ch, i) => { if (ALNUM.test(ch)) { if (first < 0) first = i; last = i; } });
  if (first < 0) return null;
  let stops = 0;
  while (cs[last + 1 + stops] === stop) stops++;
  return { type: lower(cs.slice(first, last + 1).join("")), stops };
}
// a piece's tokens: its runs of characters that are not spaces
export const tokensOf = (piece) => piece.split(SPACES).filter(Boolean);
// How a piece ends, as the splitter reads it: after its last run of terminators and any closers. `single` where that
// run is one full stop, and then `word`, the word before it: from the last space, openers taken off both ends,
// lower-cased. A full stop after a word in the splitter's list does not end a sentence.
export function endOf(piece, lists) {
  const cs = Array.from(piece);
  let i = cs.length;
  while (i > 0 && lists.closers.includes(cs[i - 1])) i--;
  let t = i;
  while (t > 0 && lists.terminators.includes(cs[t - 1])) t--;
  if (!(i - t === 1 && cs[t] === lists.stop)) return { single: false, word: null };
  let w = t;
  while (w > 0 && !IS_SPACE.test(cs[w - 1])) w--;
  let a = w, b = t;
  while (a < b && lists.openers.includes(cs[a])) a++;
  while (b > a && lists.openers.includes(cs[b - 1])) b--;
  return { single: true, word: lower(cs.slice(a, b).join("")) };
}

// the play reads nothing beside the text
export const asks = () => [];
// the options as the play takes them: a threshold it offers, and the text's own sentences where they are known
export function settle(W, opts) {
  return { threshold: THRESHOLDS.includes(opts.threshold) ? opts.threshold : DEFAULTS.threshold, key: Array.isArray(opts.key) ? opts.key : null };
}

// In how many steps a text of so many pieces and candidates is read: a piece a step where there are few, no more
// scores kept than CELLS while that leaves LEAST steps, and never fewer steps than LEAST or the text's pieces.
export const stepsOf = (pieces, candidates) => Math.max(1, Math.min(pieces, STEPS, Math.max(LEAST, Math.floor(CELLS / Math.max(1, candidates)))));
// how many pieces have been read at each step, from none
export const readAt = (pieces, steps) => Uint32Array.from({ length: steps + 1 }, (_, i) => Math.ceil((i * pieces) / steps));

// Which boundaries a list holds together. A boundary is where one piece ends and the next begins in the same
// paragraph. It is held where the piece ends in a single full stop after a word the list has, unless nothing holds
// it (`fixed`: the piece ends a list item, which is a run of its own).
export function heldBy(r, has) {
  const held = new Uint8Array(r.n);
  for (let j = 0; j + 1 < r.n; j++) if (r.para[j] === r.para[j + 1] && r.word[j] >= 0 && !r.fixed[j] && has(r.word[j])) held[j] = 1;
  return held;
}
// the words a list of types is, as the boundaries know them: a word before a full stop that is one of the types
export function stoppersOf(r, types) {
  const at = new Map(r.stoppers.map((w, i) => [w, i])), set = new Set();
  for (const w of types) if (at.has(w)) set.add(at.get(w));
  return set;
}
// the candidates a step holds to be abbreviations, by their numbers
export function learntAt(r, i) {
  const out = [];
  for (let t = 0; t < r.words.length; t++) if (r.v[i * r.words.length + t] === ABBREVIATION) out.push(t);
  return out;
}
// A cut's mistakes against the text's own sentences: the ends it makes where no sentence ends (false), and the
// sentence ends it holds together or that no list could find (lost). And how many sentences it makes of the text.
export function marksOf(r, held) {
  let made = 0, wrong = 0, lost = r.truth ? r.beyond : 0;
  for (let j = 0; j < r.n; j++) {
    const boundary = j + 1 < r.n && r.para[j] === r.para[j + 1];
    if (!boundary || !held[j]) made++;
    if (!boundary || !r.truth) continue;
    if (held[j] && r.truth[j]) lost++;
    if (!held[j] && !r.truth[j]) wrong++;
  }
  return { sentences: made, wrong, lost };
}

// a text cut by a splitter: its paragraphs, each its sentences
const cutBy = (splitter, text) => { const pieces = splitter.split(text); try { return pieces.paragraphs(); } finally { pieces.free?.(); } };
// Where a coarser cut of the same text ends its sentences, among the pieces of the finest: a flag a piece. The two are
// laid against each other by their characters that are not spaces; a cut that ends a sentence inside a piece is not a
// cut of these pieces, and the play stops.
function endsOf(ink, sentences, what) {
  const ends = new Uint8Array(ink.length);
  let j = 0;
  for (const s of sentences) {
    let need = inked(s);
    while (need > 0 && j < ink.length) need -= ink[j++];
    if (need !== 0) throw new Error(`the text cut with ${what} does not fall on the pieces of the text cut with no list`);
    ends[j - 1] = 1;
  }
  if (j !== ink.length) throw new Error(`the text cut with ${what} is not the whole text`);
  return ends;
}

// The play: `step(code, fn)` runs each call into fastwsp, and `more` holds the text as it was read and the rules it
// was read by. Gives the pieces of the text cut with no list (n of them, `para` the paragraph of each), the steps
// they are read in (`at`), the tokens and the tokens ending in one full stop counted by each step, every candidate
// (`words`, with `len` and `internal`), and for each at each step its two counts (k with a full stop, c without), the
// two ends of its score and what the step says of it (v), from the step it is first met before a full stop; the ratio's two ends at the last step; how each piece
// ends (`single`, `word` a number into `stoppers`, `fixed`); the list delivered; and where the text's own sentences
// end (`truth`, with `beyond` the ends that fall inside a piece), where they are known.
export function run(fw, W, opts, step = (code, fn) => fn(), more = {}) {
  const { Splitter, PunktFold } = fw.ground.lex;
  if (typeof more.text !== "string" || !more.rules?.splitter) throw new Error("Where it stops needs the text as it was read and the splitter's rules");
  const text = more.text, lists = listsOf(more.rules.splitter), threshold = opts.threshold || DEFAULTS.threshold;
  const made = [];                                  // the splitters and folds made, to be freed
  const splitter = (words) => { const s = words ? bare.withAbbreviations(words) : Splitter.read(bared(more.rules.splitter)); made.push(s); return s; };
  let bare = null;
  try {
    bare = splitter(null);
    const paragraphs = step("LEX-SPLIT", () => cutBy(bare, text));
    const pieces = paragraphs.flat(), n = pieces.length, para = new Uint32Array(n);
    let j = 0;
    paragraphs.forEach((p, i) => { for (let x = 0; x < p.length; x++) para[j++] = i; });
    const base = { threshold, alternative: ALTERNATIVE, stop: lists.stop, rules: { terminators: lists.terminators, closers: lists.closers, openers: lists.openers }, given: lists.abbreviations, key: opts.key || null, n, pieces, para };
    if (!n) return { ...base, steps: 0, at: new Uint32Array(1), tokens: [0], periods: [0], words: [], len: new Uint32Array(0), internal: new Uint32Array(0), k: new Uint32Array(0), c: new Uint32Array(0), lo: new Float64Array(0), hi: new Float64Array(0), v: new Uint8Array(0), lamLo: new Float64Array(0), lamHi: new Float64Array(0), single: new Uint8Array(0), word: new Int32Array(0), stoppers: [], fixed: new Uint8Array(0), truth: null, beyond: 0 };
    // the whole text folded once: its candidates, which say in how many steps it can be read
    const fold = () => { const f = new PunktFold(bare, undefined, threshold); made.push(f); return f; };
    const whole = fold();
    const last = step("LEX-PUNKT", () => { for (const p of pieces) whole.add(p); return whole.result(); });
    const words = last.types.map((t) => t.word), T = words.length, id = new Map(words.map((w, t) => [w, t]));
    const steps = stepsOf(n, T), at = readAt(n, steps), wide = steps + 1;
    const k = new Uint32Array(wide * T), c = new Uint32Array(wide * T), lo = new Float64Array(wide * T), hi = new Float64Array(wide * T), v = new Uint8Array(wide * T);
    const tokens = [0], periods = [0];
    const kept = (res, i) => {
      tokens[i] = Number(res.tokens); periods[i] = Number(res.periods);
      for (const t of res.types) {
        const x = i * T + id.get(t.word);
        k[x] = Number(t.withPeriod); c[x] = Number(t.withoutPeriod); lo[x] = t.score[0]; hi[x] = t.score[1]; v[x] = VERDICT[t.verdict];
      }
    };
    // the text read piece by piece: the fold as it stands at each step
    const reading = fold();
    for (let i = 1; i < steps; i++) kept(step("LEX-PUNKT", () => { for (let p = at[i - 1]; p < at[i]; p++) reading.add(pieces[p]); return reading.result(); }), i);
    kept(last, steps);
    const r = {
      ...base, steps, at, tokens, periods, words, len: Uint32Array.from(last.types, (t) => t.length), internal: Uint32Array.from(last.types, (t) => t.internal), k, c, lo, hi, v,
      lamLo: Float64Array.from(last.types, (t) => t.logLambda[0]), lamHi: Float64Array.from(last.types, (t) => t.logLambda[1]),
    };
    // how each piece ends, as the splitter reads it
    const single = new Uint8Array(n), word = new Int32Array(n).fill(-1), stoppers = [], seen = new Map();
    pieces.forEach((p, x) => {
      if (!(x + 1 < n && para[x] === para[x + 1])) return;
      const e = endOf(p, lists);
      if (!e.single) return;
      single[x] = 1;
      if (!seen.has(e.word)) { seen.set(e.word, stoppers.length); stoppers.push(e.word); }
      word[x] = seen.get(e.word);
    });
    Object.assign(r, { single, word, stoppers, fixed: new Uint8Array(n) });
    // every type learnt at any step, with the list delivered: one cut with all of them shows which boundaries a
    // list can hold, and that the word this page reads before a full stop is the splitter's
    const ever = new Set(lists.abbreviations);
    for (let x = 0; x < v.length; x++) if (v[x] === ABBREVIATION) ever.add(words[x % T]);
    const ink = pieces.map(inked), all = stoppersOf(r, ever);
    const cut = (list, what) => endsOf(ink, step("LEX-SPLIT", () => cutBy(splitter([...list].sort()), text)).flat(), what);
    const most = cut(ever, "every list");
    for (let x = 0; x + 1 < n; x++) {
      if (para[x] !== para[x + 1]) continue;
      const listed = word[x] >= 0 && all.has(word[x]);
      if (!most[x] && !listed) throw new Error("the splitter holds a full stop that this page reads no listed word before");
      if (most[x] && listed) r.fixed[x] = 1;
    }
    // the cuts the page derives, held to the library's: with the list as it stands at the end, with that and the
    // delivered one, and with the delivered one alone (the cut the text was read by)
    const final = learntAt(r, steps).map((t) => words[t]), both = new Set([...final, ...lists.abbreviations]);
    const agrees = (ends, list, what) => {
      const held = heldBy(r, ((set) => (w) => set.has(w))(stoppersOf(r, list)));
      for (let x = 0; x + 1 < n; x++) if (para[x] === para[x + 1] && !ends[x] !== !!held[x]) throw new Error(`the text cut with ${what} is not the cut this page derives`);
    };
    if (final.length) agrees(cut(final, "the list learnt"), final, "the list learnt");
    if (final.length && lists.abbreviations.length) agrees(cut(both, "both lists"), both, "both lists");
    agrees(endsOf(ink, W.sentences, "the list delivered"), lists.abbreviations, "the list delivered");
    // the text's own sentences, where they are known: an end that falls inside a piece is one no list can find
    r.truth = null; r.beyond = 0;
    if (opts.key) {
      const truth = new Uint8Array(n), ends = new Set();
      let sum = 0;
      for (const s of opts.key) ends.add((sum += inked(s)));
      if (sum !== ink.reduce((a, b) => a + b, 0)) throw new Error("the sentences given as the text's own are not this text");
      sum = 0;
      for (let x = 0; x < n; x++) if (ends.delete((sum += ink[x]))) truth[x] = 1;
      r.truth = truth; r.beyond = ends.size;
    }
    return r;
  } finally {
    for (const x of made) x.free?.();
  }
}

// ---------------------------------------------------------------- what a view reads off a run
// each word a piece ends in, as a candidate: the type spelt so, or -1 where the counts hold no type of that spelling
export const typesOf = (r) => { const id = new Map(r.words.map((w, t) => [w, t])); return Int32Array.from(r.stoppers, (w) => id.get(w) ?? -1); };
// the candidates in one order for every step: by the score each ends with, the highest first, and by spelling where two end level
export function orderOf(r) {
  const T = r.words.length, base = r.steps * T;
  return [...r.words.keys()].sort((a, b) => r.lo[base + b] - r.lo[base + a] || (r.words[a] < r.words[b] ? -1 : 1));
}
// the step a piece is read at
export const stepOf = (r, x) => { let i = 1; while (i < r.steps && r.at[i] <= x) i++; return i; };
// the cut a step's list makes of the whole text: the boundaries it holds together
export function cutAt(r, i, type = typesOf(r)) {
  const T = r.words.length;
  return heldBy(r, (w) => type[w] >= 0 && r.v[i * T + type[w]] === ABBREVIATION);
}
// the cut the list delivered makes
export const cutGiven = (r) => { const set = stoppersOf(r, r.given); return heldBy(r, (w) => set.has(w)); };
// The run step by step: how many types each step's list holds, which joined it and which left it there, and what the
// cut it makes of the whole text comes to. The first step is nothing read: no list.
export function storyOf(r) {
  const T = r.words.length, type = typesOf(r), out = [];
  for (let i = 0; i <= r.steps; i++) {
    const joined = [], left = [];
    let size = 0;
    for (let t = 0; t < T; t++) {
      const now = r.v[i * T + t] === ABBREVIATION, was = i > 0 && r.v[(i - 1) * T + t] === ABBREVIATION;
      if (now) size++;
      if (now && !was) joined.push(t);
      if (was && !now) left.push(t);
    }
    out.push({ i, read: r.at[i], size, joined, left, ...marksOf(r, cutAt(r, i, type)) });
  }
  return out;
}
// A cut's mistakes by the word before the full stop: how many false ends and lost ends stand after each. Under ""
// are the ends no list of abbreviations decides: after a question mark, say.
export function mistakesOf(r, held) {
  const wrong = new Map(), lost = new Map(), add = (m, w) => m.set(w, (m.get(w) || 0) + 1);
  if (r.truth) for (let j = 0; j + 1 < r.n; j++) {
    if (r.para[j] !== r.para[j + 1]) continue;
    const w = r.word[j] >= 0 ? r.stoppers[r.word[j]] : "";
    if (held[j] && r.truth[j]) add(lost, w);
    if (!held[j] && !r.truth[j]) add(wrong, w);
  }
  return { wrong, lost };
}
// A type's score at a step, taken apart for reading, in doubles: its two counts, the ratio they give among the
// step's tokens, and the three things the ratio is multiplied by. The play's own numbers are the two ends the
// library gives and the whole numbers of the second count; these are for a reader. Null before the type is met.
export function aboutOf(r, i, t) {
  const x = i * r.words.length + t, k = r.k[x], c = r.c[x];
  if (!k) return null;
  const N = r.tokens[i], dots = r.periods[i], [a, b] = fractionOf(r.alternative).map(Number), p0 = dots / N, pA = a / b, len = r.len[t];
  const lam = -2 * (k * Math.log(p0 / pA) + (c ? c * Math.log((1 - p0) / (1 - pA)) : 0));
  return { k, c, N, dots, len, lam, short: Math.exp(-len), inside: r.internal[t] + 1, pen: len ** -c, score: r.lo[x], says: r.v[x] };
}
// Where a type stands in the text, as far as `most` places: for each, the piece, whether a full stop follows the
// type there, and the words about it, whatever piece they are in. `all` is how many places there are.
export function sightsOf(r, t, most = 12) {
  const want = r.words[t], last = r.steps * r.words.length + t, all = r.k[last] + r.c[last], out = [], prev = [];
  let open = [];
  for (let x = 0; x < r.n && (out.length < Math.min(all, most) || open.length); x++) for (const tok of tokensOf(r.pieces[x])) {
    for (const s of open) s.after.push(tok);
    open = open.filter((s) => s.after.length < 3);
    const core = coreOf(tok, r.stop);
    if (core && core.type === want && core.stops < 2 && out.length < most) { const s = { x, dot: core.stops === 1, before: prev.slice(-3).join(" "), word: tok, after: [] }; out.push(s); open.push(s); }
    prev.push(tok);
    if (prev.length > 3) prev.shift();
  }
  return { all, sights: out.map((s) => ({ ...s, after: s.after.join(" ") })) };
}

// ---------------------------------------------------------------- the page's own count
// Whole numbers of 2^-P: a logarithm, 1/e and each product are counted to P binary places (PLACES), each step rounded down, so
// a value is known to far more places than the two doubles the library encloses it between are apart.
export const PLACES = 192;                          // the binary places the second count keeps
const P = BigInt(PLACES), ONE = 1n << P, SLACK = 1n << (P - 110n);
const bitsOf = (m) => m.toString(2).length;
// z + z³/3 + z⁵/5 + …, for z up to a third
function atanh(z) {
  let term = z, sum = z;
  const z2 = (z * z) >> P;
  for (let d = 3n; ; d += 2n) {
    term = (term * z2) >> P;
    if (!term) return sum;
    sum += term / d;
  }
}
let LN2 = null, INV_E = null;
// the natural logarithm of a whole number: of m = x·2^e with x from 1 up to 2, e·ln 2 + 2·atanh((x − 1)/(x + 1))
function lnWhole(m) {
  LN2 ??= 2n * atanh(ONE / 3n);
  const e = BigInt(bitsOf(m) - 1), x = (m << P) >> e;
  return 2n * atanh(((x - ONE) << P) / (x + ONE)) + e * LN2;
}
// e^−n: 1/e, from the sum of 1/j!, multiplied by itself
function expMinus(n, kept) {
  if (kept.has(n)) return kept.get(n);
  if (INV_E === null) { let e = 0n, term = ONE; for (let j = 1n; term; j++) { e += term; term /= j; } INV_E = (ONE << P) / e; }
  let out = ONE, base = INV_E;
  for (let m = n; m > 0; m = Math.floor(m / 2)) { if (m % 2) out = (out * base) >> P; base = (base * base) >> P; }
  kept.set(n, out);
  return out;
}
// a double as a whole number of 2^-P, rounded towards nought
function fixedOf(x) {
  if (x === 0) return 0n;
  const b = new DataView(new ArrayBuffer(8));
  b.setFloat64(0, Math.abs(x));
  const u = b.getBigUint64(0), e = Number(u >> 52n), frac = u & ((1n << 52n) - 1n), m = e ? frac | (1n << 52n) : frac, shift = BigInt((e || 1) - 1075) + P;
  const out = shift >= 0n ? m << shift : m >> -shift;
  return x < 0 ? -out : out;
}
// the double next above a positive one
const nextUp = (x) => { const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, x); b.setBigUint64(0, b.getBigUint64(0) + 1n); return b.getFloat64(0); };
// a fraction written a/b, or a whole number, as its two whole numbers
export const fractionOf = (text) => { const [a, b = "1"] = String(text).split("/"); return [BigInt(a), BigInt(b)]; };
// The least double that is no less than a positive fraction: a score reaches the threshold exactly when it reaches
// this. The quotient of the two as doubles is the nearest double to the fraction; where it falls short, the next is it.
export function reachedOf(text) {
  const [a, b] = fractionOf(text), d = Number(a) / Number(b);
  return fixedOf(d) * b >= a << P ? d : nextUp(d);
}
// what a score's two ends say of a type against the threshold
export const verdictOf = (lo, hi, reached) => (lo >= reached ? ABBREVIATION : hi < reached ? ORDINARY : UNDECIDED);

// The play counted again, in whole numbers and with nothing of fastwsp's. Says whether the tokens, and those ending
// in one full stop, are counted right at every step, by the token rule read again here (tokens); whether the
// candidates are the types met before a full stop, and each one's two counts at every step are the text's (counts);
// whether each score, counted here to 192 binary places from the equations, lies between the two doubles the library
// gives, at every step, and the ratio at the last (scores); whether what each step says of each type is what its
// score's two ends say against the threshold, and what the score counted here says too (lists); whether each piece
// ends as the splitter's rule reads it, and a full stop is held only where a rule could hold it (cuts); and whether
// the text's own sentence ends are where the sentences given end (marks).
export function check(W, r) {
  const none = { tokens: false, counts: false, scores: false, lists: false, cuts: false, marks: false };
  const n = r.n, T = r.words.length, S = r.steps, wide = S + 1;
  if (!Array.isArray(r.pieces) || r.pieces.length !== n || r.para.length !== n) return none;
  if (!n) { const empty = S === 0 && T === 0 && r.at.length === 1 && r.tokens.length === 1 && r.tokens[0] === 0 && r.periods[0] === 0 && r.truth === null; return { tokens: empty, counts: empty, scores: empty, lists: empty, cuts: empty, marks: empty }; }
  const same = (a, b) => a.length === b.length && Array.from(a).every((x, i) => x === b[i]);
  if (S !== stepsOf(n, T) || !same(r.at, readAt(n, S)) || [r.k, r.c, r.lo, r.hi, r.v].some((a) => a.length !== wide * T) || r.len.length !== T || r.internal.length !== T || r.tokens.length !== wide || r.periods.length !== wide) return none;
  // every piece's tokens by the token rule, and each type's counts as the pieces are read
  const id = new Map(r.words.map((w, t) => [w, t])), other = new Map();   // other: a type that is no candidate, to its count
  const kNow = new Uint32Array(T), cNow = new Uint32Array(T);
  let N = 0, dots = 0, tokens = r.tokens[0] === 0 && r.periods[0] === 0, counts = true, scores = true, lists = true, strays = 0;
  for (let t = 0; t < T; t++) {
    const cs = Array.from(r.words[t]), inside = cs.filter((ch) => ch === r.stop).length;
    if (r.internal[t] !== inside || r.len[t] !== cs.length - inside) counts = false;
    if (r.k[t] || r.c[t] || r.v[t] !== NOT_YET) counts = false;     // before anything is read, nothing is counted
  }
  const [altA, altB] = fractionOf(r.alternative), [thrA, thrB] = fractionOf(r.threshold), reached = reachedOf(r.threshold), bar = (thrA << P) / thrB, powers = new Map();
  for (let i = 1; i <= S; i++) {
    for (let p = r.at[i - 1]; p < r.at[i]; p++) for (const token of tokensOf(r.pieces[p])) {
      const core = coreOf(token, r.stop);
      if (!core) continue;
      N++;
      const t = id.get(core.type);
      if (core.stops === 1) { dots++; if (t === undefined) strays++; else kNow[t]++; }
      else if (core.stops === 0) { if (t === undefined) other.set(core.type, (other.get(core.type) || 0) + 1); else cNow[t]++; }
    }
    if (r.tokens[i] !== N || r.periods[i] !== dots) tokens = false;
    // the two logarithms every score of this step is made of: ln(p0/pA) and ln((1 − p0)/(1 − pA)), p0 = dots/N
    const A = dots ? lnWhole(BigInt(dots) * altB) - lnWhole(BigInt(N) * altA) : 0n, B = N > dots ? lnWhole(BigInt(N - dots) * altB) - lnWhole(BigInt(N) * (altB - altA)) : 0n;
    for (let t = 0; t < T; t++) {
      const x = i * T + t, k = kNow[t], c = cNow[t];
      // a type is a candidate from its first full stop: until then the play keeps nothing of it
      if (r.k[x] !== k || r.c[x] !== (k ? c : 0)) counts = false;
      if (!k) { if (r.v[x] !== NOT_YET) lists = false; continue; }
      const lam = -2n * (BigInt(k) * A + BigInt(c) * B), len = r.len[t];
      let factor = expMinus(len, powers) * BigInt(r.internal[t] + 1);
      if (c && len > 1) factor = c * Math.log2(len) > 600 ? 0n : factor / BigInt(len) ** BigInt(c);
      const score = (lam * factor) >> P, lo = r.lo[x], hi = r.hi[x];
      if (!(lo <= hi && fixedOf(lo) - SLACK <= score && score <= fixedOf(hi) + SLACK)) scores = false;
      if (i === S && !(fixedOf(r.lamLo[t]) - SLACK <= lam && lam <= fixedOf(r.lamHi[t]) + SLACK)) scores = false;
      const says = verdictOf(lo, hi, reached);
      if (r.v[x] !== says || (says === ABBREVIATION && score + SLACK < bar) || (says === ORDINARY && score - SLACK >= bar)) lists = false;
    }
  }
  // a type met before a full stop that the play does not hold is a candidate it lost
  if (strays) counts = false;
  // how each piece ends, and which boundaries a rule could hold
  const lists_ = { stop: r.stop, terminators: null, closers: null, openers: null };
  let cuts = Array.isArray(r.stoppers) && r.single.length === n && r.word.length === n && r.fixed.length === n && !!r.rules;
  if (cuts) {
    Object.assign(lists_, r.rules);
    for (let x = 0; x < n; x++) {
      const boundary = x + 1 < n && r.para[x] === r.para[x + 1], e = boundary ? endOf(r.pieces[x], lists_) : { single: false, word: null };
      if (!!r.single[x] !== e.single || (e.single ? r.stoppers[r.word[x]] !== e.word : r.word[x] !== -1) || (r.fixed[x] && !e.single)) cuts = false;
      if (x && r.para[x] < r.para[x - 1]) cuts = false;
    }
    if (new Set(r.stoppers).size !== r.stoppers.length) cuts = false;
  }
  // the text's own sentences
  let marks = r.truth === null ? r.beyond === 0 && !r.key : false;
  if (r.truth !== null && Array.isArray(r.key) && r.truth.length === n) {
    const ends = new Set();
    let sum = 0;
    for (const s of r.key) ends.add((sum += inked(s)));
    marks = true;
    sum = 0;
    for (let x = 0; x < n; x++) if (!!r.truth[x] !== ends.delete((sum += inked(r.pieces[x])))) marks = false;
    if (ends.size !== r.beyond) marks = false;
  }
  return { tokens, counts, scores, lists, cuts, marks };
}

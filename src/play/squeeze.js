// Squeeze the words: the playground's eighth play (/play/squeeze/). The text is divided into parts and a network of
// one layer is counted from it, as in Weigh the words: but a word has no weight of its own. Each word is hashed and
// falls in one of a few slots, and the words that fall in one slot share its weight. The play counts the network at
// every number of slots, and asks of each how many sentences it still gives to their own part.
//
//   SEED-STREAMS       how the sentences are dealt into hands for the test: the deal Weigh the words opens with
//   LEX-HASHING        each word's hash, 64 bits by FNV-1a; how many words fall in each slot, at each number of slots;
//                      and the sentence in view as its slots and how often it falls in each
//   DATA-NAIVE-BAYES   the counts, a fold: of slots at each number of slots, and of the words themselves
//   STAT-SELECTIVE     at each number of slots, over every sentence weighed by a network that never read it: how many
//                      are right, wrong and not answered; and, sentence by sentence against every word its own, where
//                      the squeezed network does better and where worse
//   STAT-MCNEMAR       the chance of a split as uneven as that, were the squeeze to make no difference
//   TEXT-GRAMMAR       the network's weights for one sentence's slots, written in the library's grammar and read back
//   NET-FORWARD        that sentence through the network: one score a part. Every other sentence's scores are the
//                      same sums, added here from the compiled weights
//   NET-REJECT-OPTION  the part that leads, or no answer where its lead is one the rounding could have made
//
// It touches no DOM: the Worker runs it, and the page and the site's tests count it again (check).
import { plainDraw } from "./stream.js";
import { PARTS, F, FOLDS, STREAM, doc, partsOf, parted, dealt, answer, log2Fixed } from "./weigh.js";
import { mcnemarPlain, within } from "./learn.js";

export { PARTS, F, FOLDS };
export const SLOTS = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096];   // the numbers of slots: each a half of the next
export const WAYS = 8;                              // the ways offered: each puts the words in the slots another way
export const DEAL = 1;                              // the deal of the hands: the one Weigh the words opens with
export const DEFAULTS = { parts: 4, slots: 64, way: 1 };

// The numbers of slots a text is squeezed into: from two as far as the first that is no fewer than its terms. More
// slots than that would be more weights than every word its own.
export const levelsOf = (terms) => SLOTS.filter((s, i) => !i || s < 2 * terms);
// A word as it is hashed. The first way hashes the word as it stands; another way writes its own number and a colon
// before it, so the same words fall in the slots another way.
export const salted = (way, term) => (way === 1 ? term : `${way}:${term}`);
// The slot a hash falls in, of `slots`: its remainder. Every number of slots is a power of two, so the remainder is
// the hash's last bits, and `low`, the last 32, is enough. Half as many slots is one bit fewer: two slots become one.
export const slotIn = (low, slots) => (low & (slots - 1)) >>> 0;
// The lead a sentence of n counted words must pass for an answer, in units of 2^-F: each logarithm is rounded down
// by under 2 units, so a lead of no more than this is one the rounding could have made.
export const need = (n) => 2 * n + 1;

// the play reads nothing beside the text
export const asks = () => [];
// the options as this text has them: a number of parts and a way the play offers, and a sentence of the text to weigh
export function settle(W, opts) {
  const parts = PARTS.includes(+opts.parts) ? +opts.parts : DEFAULTS.parts, n = W.sentences.length, pick = Number(opts.pick);
  const way = Number.isInteger(+opts.way) && +opts.way >= 1 && +opts.way <= WAYS ? +opts.way : DEFAULTS.way;
  return { parts, way, pick: Number.isInteger(pick) && pick >= 0 && pick < n ? pick : 0 };
}

// The network a sentence of the text meets at a level (one of r.at, or r.own): the one counted without the
// sentence's hand, which never read it. Its weights begin at `at`, a part a row.
export function netOf(r, level, s) {
  const h = r.hand[s];
  return { weights: level.held, bias: level.heldBias.subarray(h * r.k, (h + 1) * r.k), at: h * r.k * level.slots };
}
// What one sentence takes of the networks: at each number of slots, and with every word its own, the slots it falls
// in (`ids`, in increasing order), how often it falls in each (`x`), and for each a column of the weights, a part a
// row. `names` are its words as they are hashed. Given as the page holds them, so another sentence can be weighed
// without the text being read again.
export function partOf(W, r, s) {
  const terms = doc(W, s), k = r.k;
  const cut = (level, idOf) => {
    const seen = new Map(), net = netOf(r, level, s);
    for (const t of terms) { const id = idOf(t); seen.set(id, (seen.get(id) || 0) + 1); }
    const ids = [...seen.keys()].sort((a, b) => a - b);
    return { slots: level.slots, ids, x: ids.map((id) => seen.get(id)), bias: Array.from(net.bias), rows: Array.from({ length: k }, (_, c) => ids.map((id) => net.weights[net.at + c * level.slots + id])) };
  };
  return { s, k, tokens: terms.length, names: terms.map((t) => salted(r.way, W.terms[t])), at: r.at.map((level) => cut(level, (t) => slotIn(r.low[t], level.slots))), own: cut(r.own, (t) => t) };
}
// One sentence weighed by one network: the weights of its slots alone, written in the library's grammar and read
// back (every other slot's input is 0 and adds nothing), the sentence put through it, and the answer. With `names`,
// the sentence's slots and counts are the library's own hashed counts of its words, which must be the slots the
// weights were taken for.
function weighed(fw, p, k, tokens, names, step) {
  const { text, net, lex } = fw.ground;
  let x = p.x;
  if (names) {
    const pairs = step("LEX-HASHING", () => Array.from(lex.hashedCounts(names, p.slots, false), ([slot, n]) => [Number(slot), Number(n)]));
    if (pairs.length !== p.ids.length || pairs.some(([slot], i) => slot !== p.ids[i])) throw new Error("a sentence's slots are not the ones its words' hashes give");
    x = pairs.map(([, n]) => n);
  }
  // a sentence with no word of the vocabulary still has an input, which is 0: the scores are the parts' own
  const rows = p.ids.length ? p.rows : Array.from({ length: k }, () => [0]), input = p.ids.length ? x : [0];
  const written = `arch ${input.length}-${k} linear\nL1.W[:, :] = [${rows.flat().join(", ")}]\nL1.b[:] = [${p.bias.join(", ")}]`;
  const network = step("TEXT-GRAMMAR", () => text.parse(written));
  try {
    const out = step("NET-FORWARD", () => Array.from(net.forward(network, input, "exact"), String));
    const to = step("NET-REJECT-OPTION", () => { const c = net.decideOrAbstain(network, input, String(need(tokens))); return c === null || c === undefined ? -1 : Number(c); });
    return { slots: p.slots, ids: p.ids, x, out, to };
  } finally {
    network.free?.();
  }
}
// a sentence weighed at every number of slots and with every word its own: `part` is what partOf gives of it
export function weigh(fw, part, step = (code, fn) => fn()) {
  return { s: part.s, tokens: part.tokens, at: part.at.map((p) => weighed(fw, p, part.k, part.tokens, part.names, step)), own: weighed(fw, part.own, part.k, part.tokens, null, step) };
}

// The play: `step(code, fn)` runs each call into fastwsp. Gives the parts (k of them, where each begins, whether cut
// at paragraph breaks), the hand each sentence is dealt into, each part's sentences and words (documents, tokens),
// each term's hash (hi and low, 32 bits each), the numbers of slots this text is squeezed into (levels), and for
// each (at) how many terms fall in each slot (fill), the network counted on the whole text (weights, a part a row,
// and bias) and the one counted without each hand (held, heldBias), the answer every sentence gets from the network
// that never read it (to, -1 for none), how many are right, wrong and not answered, and how that stands against
// every word its own (wins, losses, and the exact test's chance). `own` is the same with every word its own slot,
// and `view` one sentence weighed at every level.
export function run(fw, W, opts, step = (code, fn) => fn()) {
  const { NaiveBayesFold } = fw.make.data, { selective, selectivePaired, mcnemar } = fw.measure.stat, { Seed } = fw.ground.seed, { fnv1a64, hashedCounts } = fw.ground.lex;
  const P = partsOf(W, opts.parts), n = W.sentences.length, terms = W.terms.length, k = P.k, way = opts.way || DEFAULTS.way;
  const base = { f: F, n, terms, asked: opts.parts, way, k, by: P.by, starts: P.starts };
  if (!k || !terms) return { ...base, k: 0, by: "none", starts: new Uint32Array(0), hand: new Uint8Array(0), hi: new Uint32Array(0), low: new Uint32Array(0), levels: [], documents: [], tokens: [], own: null, at: [], view: null };
  const part = parted(P.starts, n), levels = levelsOf(terms);
  const hand = step("SEED-STREAMS", () => {
    const seed = new Seed(DEAL);
    try { return dealt(P.starts, n, (i) => seed.draw(STREAM, i)); } finally { seed.free?.(); }
  });
  // each term's hash, and at each number of slots how many terms fall in each slot: the hashed counts of the vocabulary
  const names = W.terms.map((t) => salted(way, t)), hi = new Uint32Array(terms), low = new Uint32Array(terms);
  step("LEX-HASHING", () => {
    const enc = new TextEncoder();
    names.forEach((name, t) => { const h = BigInt.asUintN(64, BigInt(fnv1a64(enc.encode(name)))); hi[t] = Number(h >> 32n); low[t] = Number(h & 0xffffffffn); });
  });
  const fills = levels.map((slots) => step("LEX-HASHING", () => {
    const fill = new Uint32Array(slots);
    for (const [slot, m] of hashedCounts(names, slots, false)) fill[Number(slot)] = Number(m);
    return fill;
  }));
  const docs = Array.from({ length: n }, (_, s) => doc(W, s));
  // One level counted: naive Bayes on `slots` slots, a sentence a document of the slots its words fall in. The hands
  // are counted apart; all of them merged are the whole text's network; and each hand is held out in turn, the fold
  // of the others compiled, and each of its sentences answered by that network: the part's own share and the weights
  // of the sentence's slots, added. The weights are whole numbers, so the sums are exact; one call a sentence into
  // the library would give the same sums four times slower on a long text.
  const counted = (slots, idOf) => step("DATA-NAIVE-BAYES", () => {
    const hands = Array.from({ length: FOLDS }, () => new NaiveBayesFold(slots, k)), own = idOf ? docs.map((d) => d.map(idOf)) : docs;
    const weights = new Int32Array(k * slots), bias = new Int32Array(k), held = new Int32Array(FOLDS * k * slots), heldBias = new Int32Array(FOLDS * k), to = new Int8Array(n), scores = new Array(k).fill(0);
    // a fold compiled to its network, the weights and the bias written where they are kept
    const compiled = (fold, into, at, b, bat) => {
      const network = fold.network(F);
      try {
        const [rows, bs] = network.layers()[0];
        rows.forEach((row, c) => { for (let j = 0; j < slots; j++) into[at + c * slots + j] = Number(row[j]); });
        bs.forEach((v, c) => { b[bat + c] = Number(v); });
      } finally {
        network.free?.();
      }
    };
    let all = null;
    try {
      for (let s = 0; s < n; s++) hands[hand[s]].add(own[s], part[s]);
      all = new NaiveBayesFold(slots, k);
      for (const h of hands) all.merge(h);
      compiled(all, weights, 0, bias, 0);
      for (let i = 0; i < FOLDS; i++) {
        const rest = new NaiveBayesFold(slots, k);
        try {
          for (let j = 0; j < FOLDS; j++) if (j !== i) rest.merge(hands[j]);
          compiled(rest, held, i * k * slots, heldBias, i * k);
          for (let s = 0; s < n; s++) if (hand[s] === i) {
            for (let c = 0; c < k; c++) { let sum = heldBias[i * k + c]; const at = (i * k + c) * slots; for (const id of own[s]) sum += held[at + id]; scores[c] = sum; }
            to[s] = answer(scores, 0, k, need(own[s].length));
          }
        } finally {
          rest.free?.();
        }
      }
      return { slots, weights, bias, held, heldBias, to, documents: Array.from(all.documents, Number), tokens: Array.from(all.tokens, Number) };
    } finally {
      for (const h of hands) h.free?.();
      all?.free?.();
    }
  });
  const key = Array.from(part), asked = (to) => Array.from(to, (c) => (c < 0 ? null : c));
  const tally = (level) => step("STAT-SELECTIVE", () => { const x = selective(asked(level.to), key); return { right: Number(x.right), wrong: Number(x.wrong), none: Number(x.asked) }; });
  // every word its own slot: the network of Weigh the words, and what each squeezed one is held against
  const { documents, tokens, ...whole } = counted(terms, null), own = { ...whole, ...tally(whole) };
  const at = levels.map((slots, i) => {
    const { documents: d, tokens: t, ...level } = counted(slots, (term) => slotIn(low[term], slots));
    const [wins, losses] = step("STAT-SELECTIVE", () => Array.from(selectivePaired(asked(level.to), asked(own.to), key), Number));
    const test = step("STAT-MCNEMAR", () => {
      const m = mcnemar(wins, losses), bounds = m.bounds;
      try { return { exact: m.exact ?? null, lo: bounds.lo, hi: bounds.hi }; } finally { bounds.free?.(); m.free?.(); }
    });
    return { ...level, fill: fills[i], ...tally(level), wins, losses, ...test };
  });
  const r = { ...base, hand, hi, low, levels, documents, tokens, own, at, view: null };
  r.view = weigh(fw, partOf(W, r, opts.pick || 0), step);
  return r;
}
// A part run again: another sentence of the text weighed at every level, by the networks as they stand. `part` is
// what partOf gives of it.
export const again = (fw, part, opts, step) => ({ view: weigh(fw, part, step) });

// ---------------------------------------------------------------- the page's own count
const M64 = (1n << 64n) - 1n;
// the 64-bit FNV-1a hash of a text's UTF-8 bytes, in whole numbers: for each byte, the hash's bits flipped where
// the byte's are set, and the hash multiplied by the prime
export function fnvPlain(text) {
  let h = 0xcbf29ce484222325n;
  for (const b of new TextEncoder().encode(text)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & M64;
  return h;
}
// the weights naive Bayes gives some counts over `slots` slots: a logarithm a count met, kept, since most counts
// are met many times
function model(slots, k, c) {
  const all = c.documents.reduce((a, b) => a + b, 0), kept = Array.from({ length: k }, () => new Map());
  return {
    bias: c.documents.map((d) => log2Fixed(d, all)),
    weight(cls, id) {
      const m = c.of[cls * slots + id];
      let w = kept[cls].get(m);
      if (w === undefined) kept[cls].set(m, (w = log2Fixed(1 + m, slots + c.tokens[cls])));
      return w;
    },
  };
}
// how one answer stands against another on a sentence of part `own`: right beats none, and none beats wrong
const rank = (to, own) => (to === own ? 2 : to < 0 ? 1 : 0);
// The play counted again, in whole numbers and with nothing of fastwsp's. Says whether the parts are the text's, the
// hands are the deal's draws and each part's sentences and words are counted right (parts); whether every term's
// hash is FNV-1a of its word and every slot holds as many terms as the hashes' remainders put there (hash); whether
// every weight and bias, at every number of slots and with every word its own, of the whole network and of each one
// held out, is the logarithm naive Bayes gives the counts (weights); whether every sentence's answer at every level
// is the one the counts without its hand give, and the right, wrong and unanswered are counted right (answers);
// whether each level's wins and losses against every word its own are those, and the chance the exact test's
// (score); and whether the sentence in view falls in the slots said, sums to its scores and is answered so (view).
export function check(W, r) {
  const same = (a, b) => a.length === b.length && Array.from(a).every((x, i) => x === b[i]);
  const P = partsOf(W, r.asked), n = W.sentences.length, T = W.terms.length;
  if (!P.k || !T) {
    const none = r.k === 0 && r.own === null && r.at.length === 0 && r.levels.length === 0 && r.view === null;
    return { parts: none, hash: r.hi.length === 0 && r.low.length === 0, weights: none, answers: none, score: none, view: none };
  }
  const k = P.k, part = parted(P.starts, n), hand = dealt(P.starts, n, (i) => plainDraw(DEAL, STREAM, i)), levels = levelsOf(T);
  if (!r.own || !Array.isArray(r.at) || r.at.length !== levels.length || !same(r.levels, levels)) return { parts: false, hash: false, weights: false, answers: false, score: false, view: false };
  // each term's hash, and the slot it falls in at each number of slots: the hash's remainder
  const hashes = W.terms.map((t) => fnvPlain(salted(r.way, t))), slotOf = levels.map((s) => Uint32Array.from(hashes, (h) => Number(h % BigInt(s))));
  let hash = r.hi.length === T && r.low.length === T && hashes.every((h, t) => r.hi[t] === Number(h >> 32n) && r.low[t] === Number(h & 0xffffffffn));
  levels.forEach((s, i) => {
    const fill = new Uint32Array(s);
    for (const id of slotOf[i]) fill[id]++;
    if (!(r.at[i].slots === s && same(r.at[i].fill, fill))) hash = false;
  });
  const docs = Array.from({ length: n }, (_, s) => doc(W, s));
  // One level counted again: each hand's count of each slot in each part; the counts of every hand, and of every
  // hand but one; the networks those give; and every sentence answered by the one without its hand.
  const recount = (slots, idOf, level) => {
    const size = k * slots, of = new Uint32Array(FOLDS * size), documents = new Uint32Array(FOLDS * k), tokens = new Uint32Array(FOLDS * k);
    for (let s = 0; s < n; s++) {
      const h = hand[s] * k + part[s];
      documents[h]++;
      for (const t of docs[s]) { of[h * slots + idOf(t)]++; tokens[h]++; }
    }
    const total = { of: new Uint32Array(size), documents: new Array(k).fill(0), tokens: new Array(k).fill(0) };
    for (let h = 0; h < FOLDS; h++) {
      for (let j = 0; j < size; j++) total.of[j] += of[h * size + j];
      for (let c = 0; c < k; c++) { total.documents[c] += documents[h * k + c]; total.tokens[c] += tokens[h * k + c]; }
    }
    const without = (i) => ({ of: total.of.map((v, j) => v - of[i * size + j]), documents: total.documents.map((d, c) => d - documents[i * k + c]), tokens: total.tokens.map((d, c) => d - tokens[i * k + c]) });
    const whole = model(slots, k, total), rest = Array.from({ length: FOLDS }, (_, i) => model(slots, k, without(i)));
    const weighs = (m, weights, at, bias) => {
      for (let c = 0; c < k; c++) {
        if (bias[c] !== m.bias[c]) return false;
        for (let j = 0; j < slots; j++) if (weights[at + c * slots + j] !== m.weight(c, j)) return false;
      }
      return true;
    };
    const weights = level.slots === slots && level.weights.length === size && level.bias.length === k && level.held.length === FOLDS * size && level.heldBias.length === FOLDS * k
      && weighs(whole, level.weights, 0, level.bias) && rest.every((m, i) => weighs(m, level.held, i * size, level.heldBias.subarray(i * k, (i + 1) * k)));
    // a sentence's scores from the network without its hand
    const scores = (s) => { const m = rest[hand[s]]; return Array.from({ length: k }, (_, c) => docs[s].reduce((a, t) => a + m.weight(c, idOf(t)), m.bias[c])); };
    const to = new Int8Array(n);
    let right = 0, wrong = 0, none = 0;
    for (let s = 0; s < n; s++) {
      to[s] = answer(scores(s), 0, k, need(docs[s].length));
      if (to[s] < 0) none++; else if (to[s] === part[s]) right++; else wrong++;
    }
    const answers = level.to.length === n && same(level.to, to) && level.right === right && level.wrong === wrong && level.none === none;
    return { weights, answers, to, scores, documents: total.documents, tokens: total.tokens };
  };
  const own = recount(T, (t) => t, r.own), mine = levels.map((s, i) => recount(s, (t) => slotOf[i][t], r.at[i]));
  const parts = r.k === k && r.by === P.by && r.n === n && r.terms === T && same(r.starts, P.starts) && same(r.hand, hand) && same(r.documents, own.documents) && same(r.tokens, own.tokens);
  // each level against every word its own, sentence by sentence
  const score = mine.every((m, i) => {
    let wins = 0, losses = 0;
    for (let s = 0; s < n; s++) { const a = rank(m.to[s], part[s]), b = rank(own.to[s], part[s]); if (a > b) wins++; else if (a < b) losses++; }
    const x = r.at[i], p = mcnemarPlain(wins, losses);
    // the chance is the fraction counted here where the library gives one, and always inside the library's two ends
    return x.wins === wins && x.losses === losses && (x.exact === null || x.exact === p) && within(p, x.lo, x.hi);
  });
  // the sentence in view: at each level the slots its words fall in, their weights added to each part's own, and the answer
  const v = r.view;
  let view = !!v && Number.isInteger(v.s) && v.s >= 0 && v.s < n && v.tokens === docs[v.s].length && Array.isArray(v.at) && v.at.length === levels.length && !!v.own;
  if (view) {
    const seen = (m, idOf, x) => {
      const count = new Map();
      for (const t of docs[v.s]) { const id = idOf(t); count.set(id, (count.get(id) || 0) + 1); }
      const ids = [...count.keys()].sort((a, b) => a - b), total = m.scores(v.s);
      return same(x.ids, ids) && same(x.x, ids.map((id) => count.get(id))) && Array.isArray(x.out) && same(x.out.map(Number), total) && x.to === answer(total, 0, k, need(v.tokens));
    };
    view = seen(own, (t) => t, v.own) && mine.every((m, i) => v.at[i].slots === levels[i] && seen(m, (t) => slotOf[i][t], v.at[i]));
  }
  return { parts, hash, weights: own.weights && mine.every((m) => m.weights), answers: own.answers && mine.every((m) => m.answers), score, view };
}

// ---------------------------------------------------------------- what the page shows
// a weight in bits
export const inBits = (r, units) => units / 2 ** r.f;
// the level of so many slots: where the text has not that number, the most it has under it, or its fewest
export function levelOf(r, slots) {
  let at = 0;
  r.levels.forEach((s, i) => { if (s <= slots) at = i; });
  return at;
}
// how many weights a network of so many slots has: a weight a slot a part, and each part's own
export const weightsOf = (r, slots) => r.k * slots + r.k;
// Each slot's lean in a network counted on the whole text (`weights`, a part a row of `slots`): the part it weighs
// most towards, and by how many units over the next part.
export function leansOf(k, slots, weights) {
  const to = new Uint8Array(slots), by = new Float64Array(slots);
  for (let j = 0; j < slots; j++) {
    let best = 0, next = -Infinity;
    for (let c = 1; c < k; c++) {
      const v = weights[c * slots + j];
      if (v > weights[best * slots + j]) { next = weights[best * slots + j]; best = c; } else if (v > next) next = v;
    }
    to[j] = best;
    by[j] = weights[best * slots + j] - next;
  }
  return { to, by };
}
// A level read: which terms fall in each slot (`of`, the commonest first), each slot's lean (`slot`) and each
// term's own (`word`, in the network where every word has its own weight), and what the squeeze did to the words. A
// word keeps its lean where its slot weighs most towards the part the word weighs most towards on its own, and
// loses it where the slot weighs most towards another. A slot is mixed where words that lean to different parts meet.
export function reading(W, r, i) {
  const level = r.at[i], slots = level.slots, slot = leansOf(r.k, slots, level.weights), word = leansOf(r.k, r.terms, r.own.weights);
  const of = Array.from({ length: slots }, () => []), mixed = new Uint8Array(slots);
  for (let t = 0; t < r.terms; t++) of[slotIn(r.low[t], slots)].push(t);
  let used = 0, most = 0, meet = 0, kept = 0, lost = 0;
  for (let j = 0; j < slots; j++) {
    const ts = of[j];
    if (!ts.length) continue;
    ts.sort((a, b) => W.count[b] - W.count[a] || a - b);
    used++;
    if (ts.length > most) most = ts.length;
    if (ts.some((t) => word.to[t] !== word.to[ts[0]])) { mixed[j] = 1; meet++; }
    for (const t of ts) if (word.to[t] === slot.to[j]) kept++; else lost++;
  }
  return { slots, slot, word, of, mixed, used, most, meet, kept, lost };
}
// A sentence of the text slot by slot at a level: each of its counted words in the order they stand, with its term,
// the slot it falls in, and what the slot's weight adds to each part against the mean of the parts, in bits, in the
// network that never read the sentence.
export function pulls(W, r, i, s) {
  const level = r.at[i], net = netOf(r, level, s), out = [];
  for (const t of doc(W, s)) {
    const id = slotIn(r.low[t], level.slots), col = Array.from({ length: r.k }, (_, c) => net.weights[net.at + c * level.slots + id]), mean = col.reduce((a, b) => a + b, 0) / r.k;
    out.push({ t, id, pull: col.map((w) => (w - mean) / 2 ** r.f) });
  }
  return out;
}
// a term's hash as sixteen hexadecimal digits
export const hexOf = (r, t) => r.hi[t].toString(16).padStart(8, "0") + r.low[t].toString(16).padStart(8, "0");

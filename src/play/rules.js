// Write the rules: the playground's seventh play (/play/rules/). The text is divided into parts, as Weigh the words
// divides it. A rule says: a sentence that holds this word goes to that part. A list is rules in order, the first
// that holds answering, and a part for the sentences none answers. fastwsp compiles the list into a network, weight
// for weight, and reads the list back out of the weights; the units of the network are shuffled, and it is read again.
//
//   SEED-STREAMS           the hands the sentences are dealt into for the test, and the draws of a shuffle
//   STAT-INFORMATION-GAIN  the word the next rule is made of: the one that tells most about the parts of the
//                          sentences no rule has answered yet, chosen exactly
//   BUILD-DECISION-LIST    the list compiled into a network: two units a word, a unit a rule, an output a part
//   COUNT-PARAMS           the weights the network has
//   COUNT-COMPILED         the weights the size law says such a list compiles to
//   TABLE-EXHAUSTIVE       the network's outputs at every way its words can stand in a sentence
//   TABLE-AGREEMENT        the share of those ways at which the network decides as the list
//   READ-STRUCTURE         the list read back from the weights alone, whatever the order and the scale of the units
//   READ-POSITION          the reader that looks only where the compiler put things: the control
//   SYM-PERMUTE            the units of a hidden layer put in another order
//   SYM-RESCALE            a unit scaled on its way in and back on its way out
//   TABLE-SAME-FUNCTION    whether the shuffled network gives the outputs of the compiled one at every point
//   COUNT-EDIT             how many weights the shuffle moved
//   SYM-CANONICAL          both networks brought to one form, to be compared weight for weight
//   DATA-NAIVE-BAYES       the sentences of a hand held out, answered by counting on the others
//   STAT-MCNEMAR           whether lists suggested and counting differ on the sentences neither read
//
// It touches no DOM: the Worker runs it, and the page and the site's tests count it again (check).
import { plainDraw } from "./stream.js";
import { PARTS, FOLDS, F, partsOf, parted, dealt } from "./weigh.js";
import { colsOf, sparse, countedPlain, mcnemarPlain, within } from "./learn.js";

export { PARTS, FOLDS };
export const RULES_MOST = 10;                       // the most rules a list holds: the network's table has 2^rules points
export const SUGGESTED = 6;                         // the rules of the list the page opens with, and of each list suggested for the test
export const SEED = 1;                              // the seed the hands are dealt by
export const HANDS = "play.rules.hands";            // the stream a hand draws from: a draw a sentence
export const SHUFFLE = "play.rules.shuffle";        // the stream a shuffle draws from: a draw a hidden unit for its place, one for its scale
export const SHUFFLES = 8;                          // the shuffles offered, each a seed of that stream; 0 is the network as compiled
export const SCALES = ["2", "3", "1/2", "1/3"];     // what a unit may be scaled by
export const DEFAULTS = { parts: 4, shuffle: 0 };

// what the Worker asks the text's reader to read beside the text: the words a link's rules are made of
export const asks = (opts) => (Array.isArray(opts.words) ? opts.words.slice(0, RULES_MOST).map(String) : []);
// A list made fit: each rule a column and a part, a column once, at most RULES_MOST of them; `def` the part for the
// sentences no rule answers, or -1 where the list names none.
export function fit(list, T, k) {
  if (!list || !Array.isArray(list.rules)) return null;
  const seen = new Set(), rules = [];
  for (const rule of list.rules) {
    const c = Number(rule?.[0]), to = Number(rule?.[1]);
    if (!Number.isInteger(c) || c < 0 || c >= T || seen.has(c) || !Number.isInteger(to) || to < 0 || to >= k || rules.length >= RULES_MOST) continue;
    seen.add(c);
    rules.push([c, to]);
  }
  const def = list.def === null || list.def === undefined ? -1 : Number(list.def);
  return { rules, def: Number.isInteger(def) && def >= 0 && def < k ? def : -1 };
}
// the options as the play offers them: a list as columns, or a link's words (read beside the text) with their parts
export function settle(W, opts) {
  const parts = PARTS.includes(+opts.parts) ? +opts.parts : DEFAULTS.parts;
  const shuffle = Number.isInteger(+opts.shuffle) && +opts.shuffle >= 0 && +opts.shuffle <= SHUFFLES ? +opts.shuffle : DEFAULTS.shuffle;
  let list = opts.list || null;
  if (!list && Array.isArray(opts.words) && opts.words.length) {
    const col = new Map(Array.from(colsOf(W), (t, i) => [t, i]));
    list = { rules: asks(opts).map((_, i) => [col.get(W.asked[i]) ?? -1, Number(opts.to?.[i])]), def: opts.def };
  }
  return { parts, shuffle, list, suggest: !!opts.suggest };
}

// ---------------------------------------------------------------- a list, on sentences
// the rule that answers each of the sentences: the first whose word the sentence holds, or the number of rules where
// none does. `X` a sentence its columns (c); `among` the sentences asked, all of them where none is given.
export function fired(X, T, rules, among = null) {
  const of = new Int16Array(T).fill(-1), R = rules.length, n = among ? among.length : X.length, out = new Uint8Array(n);
  rules.forEach(([c], i) => { of[c] = i; });
  for (let i = 0; i < n; i++) {
    const x = X[among ? among[i] : i].c;
    let best = R;
    for (let j = 0; j < x.length; j++) { const r = of[x[j]]; if (r >= 0 && r < best) best = r; }
    out[i] = best;
  }
  return out;
}
// the commonest part of a count a part, the lowest of those as common; -1 where every count is nought
const commonest = (counts) => { let best = -1; for (let c = 0; c < counts.length; c++) if (counts[c] > 0 && (best < 0 || counts[c] > counts[best])) best = c; return best; };
// The part a list sends the sentences no rule answers to where it names none: the commonest part among them, or among
// all the sentences where the rules answer every one.
export function restPart(X, part, k, T, rules, among) {
  const at = fired(X, T, rules, among), left = new Uint32Array(k), all = new Uint32Array(k);
  for (let i = 0; i < among.length; i++) { all[part[among[i]]]++; if (at[i] === rules.length) left[part[among[i]]]++; }
  const c = commonest(left);
  return c >= 0 ? c : Math.max(0, commonest(all));
}
// What a list does on every sentence: for each rule how many sentences it answers and how many of them rightly
// (rules), the same for the sentences left to the default (rest), and how many sentences are right in all.
export function tallyOf(at, part, list) {
  const R = list.rules.length, rules = Array.from({ length: R }, () => [0, 0]), rest = [0, 0];
  let right = 0;
  for (let s = 0; s < at.length; s++) {
    const row = at[s] < R ? rules[at[s]] : rest, to = at[s] < R ? list.rules[at[s]][1] : list.def;
    row[0]++;
    if (to === part[s]) { row[1]++; right++; }
  }
  return { rules, rest, right };
}
// For the sentences no rule has answered yet: how many of each part hold each column (hold, a column a row of k) and
// how many of each part there are (total); `open` is how many they are.
export function tables(X, part, k, T, rules, among) {
  const at = fired(X, T, rules, among), hold = new Uint32Array(T * k), total = new Uint32Array(k);
  let open = 0;
  for (let i = 0; i < among.length; i++) {
    if (at[i] !== rules.length) continue;
    const s = among[i], x = X[s].c;
    open++; total[part[s]]++;
    for (let j = 0; j < x.length; j++) hold[x[j] * k + part[s]]++;
  }
  return { hold, total, open };
}
// the part most of the sentences holding a column are of, the lowest of those as common
const leading = (hold, c, k) => { let best = 0; for (let j = 1; j < k; j++) if (hold[c * k + j] > hold[c * k + best]) best = j; return best; };

// ---------------------------------------------------------------- the library's part
// The next rule for the sentences `among`, after `rules`: the word that tells most about the parts of the sentences
// still unanswered, by information gain, chosen exactly; the commoner word where two tell as much. Its part is the
// one most of the sentences holding it are of. Gives [column, part, lo, hi], the gain in bits enclosed, or null where
// no word tells anything (the sentences left are all of one part, or none is left).
function suggestWith(fw, X, part, k, T, among, rules, step) {
  const { hold, total } = tables(X, part, k, T, rules, among);
  return step("STAT-INFORMATION-GAIN", () => {
    const { informationGain, ChoiceFold } = fw.measure.stat, fold = new ChoiceFold(), cand = [];
    const table = (c) => { const row = Array.from(hold.subarray(c * k, c * k + k)); return [row, row.map((v, j) => total[j] - v)]; };
    try {
      for (let c = 0; c < T; c++) {
        let sum = 0;
        for (let j = 0; j < k; j++) sum += hold[c * k + j];
        if (!sum) continue;
        const g = informationGain(table(c));
        try { fold.add(g); } finally { g.free?.(); }
        cand.push(c);
      }
      const choice = fold.choice;
      if (!choice) return null;
      let c;
      try { c = cand[choice.best[0]]; } finally { choice.free?.(); }
      const g = informationGain(table(c)), iv = g.gain;
      try { return [c, leading(hold, c, k), iv.lo, iv.hi]; } finally { iv.free?.(); g.free?.(); }
    } finally {
      fold.free?.();
    }
  });
}
// A list suggested rule by rule for the sentences `among`, `most` rules at the most: { rules, def, gains }, each
// rule's gain in bits enclosed.
function suggestList(fw, X, part, k, T, among, most, step) {
  const rules = [], gains = [];
  while (rules.length < most) {
    const next = suggestWith(fw, X, part, k, T, among, rules, step);
    if (!next) break;
    rules.push([next[0], next[1]]);
    gains.push([next[2], next[3]]);
  }
  return { rules, def: restPart(X, part, k, T, rules, among), gains };
}
// The list in force: the one asked for, made fit, or `else` where none is asked for; with `opts.suggest`, and room
// in the list, the next rule the library suggests after it (`none` says no word tells any more). A list that names
// no part for the sentences its rules leave is given the commonest part among them.
function listFor(fw, X, part, k, T, opts, otherwise, step) {
  const all = Uint32Array.from({ length: X.length }, (_, s) => s), asked = fit(opts.list, T, k) || otherwise;
  let rules = asked.rules, none = false;
  if (opts.suggest && rules.length < RULES_MOST) {
    const next = suggestWith(fw, X, part, k, T, all, rules, step);
    if (next) rules = [...rules, [next[0], next[1]]];
    else none = true;
  }
  return { list: { rules, def: asked.def >= 0 ? asked.def : restPart(X, part, k, T, rules, all) }, none };
}
// input i of d as the compiler takes a comparison's coefficients
const unit = (i, d) => Array.from({ length: d }, (_, j) => (j === i ? 1 : 0));
// the rules as the compiler takes them: rule i asks whether input i is 1 or more
const compiled = (list) => list.rules.map(([, to], i) => [[[unit(i, list.rules.length), ">=", 1]], to]);
// every way the words of `R` rules can stand in a sentence, the first word slowest: point p holds word i where bit
// R - 1 - i of p is set
export const pointAt = (p, R) => Array.from({ length: R }, (_, i) => (p >> (R - 1 - i)) & 1);
// what a list answers at a point, and the rule that answers (the number of rules where none does)
export const ruleAt = (x) => { const i = x.indexOf(1); return i < 0 ? x.length : i; };
export const answerAt = (list, x) => { const i = ruleAt(x); return i < x.length ? list.rules[i][1] : list.def; };
// a layer as the library gives it: its rows, its biases and its activation, every number an exact text
const layersOf = (net) => net.layers().map(([rows, bias, act]) => [rows.map((row) => Array.from(row, String)), Array.from(bias, String), String(act)]);
// the place and the scale each hidden unit of a list of R rules is shuffled to: unit u of the first hidden layer (2R
// units) and unit j of the second (R units) are put in the order of their draws, the earlier unit first where two
// draw alike, and the unit that comes to place v is scaled by the scale its draw picks
export function shuffling(R, draw) {
  const order = (n, from) => Array.from({ length: n }, (_, u) => u).sort((a, b) => { const x = BigInt.asUintN(64, BigInt(draw(from + a))), y = BigInt.asUintN(64, BigInt(draw(from + b))); return x < y ? -1 : x > y ? 1 : a - b; });
  const scale = (n, from) => Array.from({ length: n }, (_, v) => SCALES[Number(BigInt.asUintN(64, BigInt(draw(from + v))) % BigInt(SCALES.length))]);
  return { order: [order(2 * R, 0), order(R, 2 * R)], scales: [scale(2 * R, 3 * R), scale(R, 5 * R)] };
}

// The list at work: which rule answers each sentence and how the rules do (fired, tally); and, with a rule or more,
// the network fastwsp compiles it to (net: its layers, its weights counted and as the size law gives them), its
// outputs at every point (table, a point a row of k whole numbers), the share of the points at which it decides as
// the list (agrees), the list read back (read), and the network shuffled (shuffled), where a shuffle is asked for.
function build(fw, X, part, k, T, list, shuffle, step) {
  const { compileRules } = fw.make.build, { params, compiledSize, editSize } = fw.law.count, { tabulate, agreement, sameFunction } = fw.law.table;
  const { byStructure, byPosition, RuleList } = fw.know.read, { permute, rescale, canonical } = fw.law.sym, { Seed } = fw.ground.seed;
  const R = list.rules.length, at = fired(X, T, list.rules);
  const out = { list, fired: at, tally: tallyOf(at, part, list), net: null, table: null, agrees: null, read: null, shuffle: 0, shuffled: null };
  if (!R) return out;
  const rules = compiled(list), dom = Array.from({ length: R }, () => [0, 1]);
  const net = step("BUILD-DECISION-LIST", () => compileRules(rules, list.def, k, dom, "weighted"));
  const want = RuleList.fromRules(rules, list.def, R, k);
  const reads = (code, reader, of) => step(code, () => { const got = reader(of); try { return got ? { text: String(got), same: got.equals(want) } : null; } finally { got?.free?.(); } });
  try {
    out.net = { layers: layersOf(net), params: Number(step("COUNT-PARAMS", () => params(net))), law: Number(step("COUNT-COMPILED", () => compiledSize(R, R, R, k, "weighted"))) };
    const table = new Int32Array((1 << R) * k);
    for (const [x, outs] of step("TABLE-EXHAUSTIVE", () => tabulate(net, dom))) {
      const p = x.reduce((n, v) => 2 * n + Number(v), 0);
      for (let c = 0; c < k; c++) table[p * k + c] = Number(outs[c]);
    }
    out.table = table;
    out.agrees = String(step("TABLE-AGREEMENT", () => agreement(net, Array.from({ length: 1 << R }, (_, p) => { const x = pointAt(p, R); return [x, answerAt(list, x)]; }))));
    out.read = { structure: reads("READ-STRUCTURE", byStructure, net), position: reads("READ-POSITION", byPosition, net) };
    if (shuffle > 0) {
      const plan = step("SEED-STREAMS", () => { const seed = new Seed(shuffle); try { return shuffling(R, (i) => seed.draw(SHUFFLE, i)); } finally { seed.free?.(); } });
      // each step gives a new network: the one before it is given back
      const next = (code, from, make) => step(code, () => { const to = make(from); if (from !== net) from.free?.(); return to; });
      let moved = next("SYM-PERMUTE", net, (a) => permute(a, "L1", plan.order[0]));
      moved = next("SYM-PERMUTE", moved, (a) => permute(a, "L2", plan.order[1]));
      for (const [l, scales] of plan.scales.entries()) for (const [u, by] of scales.entries()) moved = next("SYM-RESCALE", moved, (a) => rescale(a, `L${l + 1}`, u, by));
      try {
        out.shuffle = shuffle;
        out.shuffled = {
          ...plan, layers: layersOf(moved),
          same: !!step("TABLE-SAME-FUNCTION", () => sameFunction(net, moved, dom)),
          moved: Number(step("COUNT-EDIT", () => editSize(net, moved))),
          structure: reads("READ-STRUCTURE", byStructure, moved), position: reads("READ-POSITION", byPosition, moved),
          // one form for both: where the library has none for such a network, the page says nothing of it
          canonical: step("SYM-CANONICAL", () => {
            let a = null, b = null;
            try { a = canonical(net); b = canonical(moved); return Number(editSize(a, b)); } catch { return null; } finally { a?.free?.(); b?.free?.(); }
          }),
        };
      } finally {
        moved.free?.();
      }
    }
    return out;
  } finally {
    want.free?.(); net.free?.();
  }
}
// The test: the sentences dealt into hands, and for each hand a list suggested from the others, and counting on the
// others, answer it. Gives the part each sentence is given by the list that never read it and by counting (held,
// heldCounted), each hand's list (lists), how the two do (rules, counted) and the exact test between them.
function test(fw, X, part, k, T, hand, step) {
  const { NaiveBayesFold } = fw.make.data, { mcnemar } = fw.measure.stat;
  const n = X.length, held = new Int8Array(n).fill(-1), heldCounted = new Int8Array(n).fill(-1), lists = [];
  for (let h = 0; h < FOLDS; h++) {
    const out = [], rest = [];
    for (let s = 0; s < n; s++) (hand[s] === h ? out : rest).push(s);
    if (!out.length) { lists.push(null); continue; }
    const list = suggestList(fw, X, part, k, T, rest, SUGGESTED, step), at = fired(X, T, list.rules, out);
    lists.push({ rules: list.rules, def: list.def });
    out.forEach((s, i) => { held[s] = at[i] < list.rules.length ? list.rules[at[i]][1] : list.def; });
    step("DATA-NAIVE-BAYES", () => {
      const fold = new NaiveBayesFold(T, k), words = (s) => { const ws = []; for (let i = 0; i < X[s].c.length; i++) for (let j = 0; j < X[s].v[i]; j++) ws.push(X[s].c[i]); return ws; };
      try {
        for (const s of rest) fold.add(words(s), part[s]);
        for (const s of out) {
          const scores = Array.from(fold.scores(words(s), F), Number);
          let best = 0;
          for (let c = 1; c < k; c++) if (scores[c] > scores[best]) best = c;
          heldCounted[s] = best;
        }
      } finally {
        fold.free?.();
      }
    });
  }
  const tally = (v) => { let ok = 0; for (let s = 0; s < n; s++) if (v[s] === part[s]) ok++; return { right: ok, wrong: n - ok }; };
  let wins = 0, losses = 0;
  for (let s = 0; s < n; s++) { const a = held[s] === part[s], b = heldCounted[s] === part[s]; if (a && !b) wins++; if (!a && b) losses++; }
  const chance = step("STAT-MCNEMAR", () => { const m = mcnemar(wins, losses), bounds = m.bounds; try { return { exact: m.exact ?? null, lo: bounds.lo, hi: bounds.hi }; } finally { bounds.free?.(); m.free?.(); } });
  return { held, heldCounted, lists, rules: tally(held), counted: tally(heldCounted), wins, losses, ...chance };
}

// The play: `step(code, fn)` runs each call into fastwsp. Gives the parts (k of them, where each begins), the terms a
// rule may be made of (cols), each sentence's hand, the list the library suggests for the whole text (suggested), the
// list in force and what it does (list, fired, tally), its network and what is read of it (net, table, agrees, read,
// shuffle, shuffled), and the test (tests).
export function run(fw, W, opts, step = (code, fn) => fn()) {
  const { Seed } = fw.ground.seed;
  const P = partsOf(W, opts.parts), n = W.sentences.length, k = P.k, cols = colsOf(W), T = cols.length;
  const base = { n, all: W.terms.length, terms: T, asked: opts.parts, k, by: P.by, starts: P.starts, cols };
  if (!k || !T) return { ...base, k: 0, by: "none", starts: new Uint32Array(0), hand: new Uint8Array(0), suggested: null, list: { rules: [], def: -1 }, fired: new Uint8Array(0), tally: null, net: null, table: null, agrees: null, read: null, shuffle: 0, shuffled: null, none: false, tests: null };
  const part = parted(P.starts, n);
  const hand = step("SEED-STREAMS", () => { const seed = new Seed(SEED); try { return dealt(P.starts, n, (s) => seed.draw(HANDS, s)); } finally { seed.free?.(); } });
  const X = sparse(W, cols, hand), all = Uint32Array.from({ length: n }, (_, s) => s);
  const suggested = suggestList(fw, X, part, k, T, all, SUGGESTED, step);
  const { list, none } = listFor(fw, X, part, k, T, opts, { rules: suggested.rules, def: suggested.def }, step);
  return { ...base, hand, suggested, ...build(fw, X, part, k, T, list, opts.shuffle, step), none, tests: test(fw, X, part, k, T, hand, step) };
}
// A part run again, on what the page holds of the last run and without reading the text: another list, or the list
// with the next rule the library suggests (`opts.suggest`; `none` says no word tells any more), or another shuffle.
// `g` is { X, part, k, T }, the sentences as the play takes them and the part of each.
export function again(fw, g, opts, step = (code, fn) => fn()) {
  const { X, part, k, T } = g, { list, none } = listFor(fw, X, part, k, T, opts, { rules: [], def: -1 }, step);
  const shuffle = Number.isInteger(+opts.shuffle) && +opts.shuffle >= 0 && +opts.shuffle <= SHUFFLES ? +opts.shuffle : 0;
  return { ...build(fw, X, part, k, T, list, shuffle, step), none };
}

// ---------------------------------------------------------------- the page's own count
// a number of one of fastwsp's exact texts as a fraction, and fractions put together: [numerator, denominator > 0]
const frac = (text) => { const [a, b = "1"] = String(text).split("/"); return [BigInt(a), BigInt(b)]; };
const gcd = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a; };
const lowest = ([a, b]) => { const g = gcd(a, b) || 1n; return [a / g, b / g]; };
const mul = (x, y) => [x[0] * y[0], x[1] * y[1]];
const add = (x, y) => (x[1] === y[1] ? [x[0] + y[0], x[1]] : [x[0] * y[1] + y[0] * x[1], x[1] * y[1]]);
const textOf = (x) => { const [a, b] = lowest(x); return b === 1n ? `${a}` : `${a}/${b}`; };
const above = (x, y) => x[0] * y[1] > y[0] * x[1];
// A network run by hand at a point, in exact fractions: each layer its rows times what comes in, plus its biases, a
// relu layer letting nothing below nought through. The layers as layersOf gives them, read once (`read`).
export const readLayers = (layers) => layers.map(([rows, bias, act]) => ({ rows: rows.map((row) => row.map((w, i) => [i, frac(w)]).filter(([, w]) => w[0] !== 0n)), bias: bias.map(frac), relu: act === "relu" }));
function through(layers, x) {
  const out = [];
  let v = x.map((n) => [BigInt(n), 1n]);
  for (const L of layers) {
    v = L.rows.map((row, u) => {
      let sum = L.bias[u];
      for (const [i, w] of row) if (v[i][0] !== 0n) sum = add(sum, mul(w, v[i]));
      return L.relu && sum[0] < 0n ? [0n, 1n] : lowest(sum);
    });
    out.push(v);
  }
  return out;
}
// the outputs at a point, each a fraction in lowest terms
export const runAt = (layers, x) => through(layers, x).at(-1);
// what every unit holds at a point, layer by layer, the point itself first: each an exact text
export const valuesAt = (layers, x) => [x.map(String), ...through(layers, x).map((v) => v.map(textOf))];
// the output that leads at a point, the lowest of those that lead alike
export const leads = (outs) => { let best = 0; for (let c = 1; c < outs.length; c++) if (above(outs[c], outs[best])) best = c; return best; };
// the list as fastwsp writes a reading: a rule a line, the inputs x0, x1, … in the list's order
export const listText = (list) => [...list.rules.map(([, to], i) => `${i ? "elif" : "if"} x${i} >= 1: ${to}`), `else: ${list.def}`].join("\n");
// the weights a list of R rules over R words compiles to, for k parts: two units a word, a unit a rule, an output a
// part, each with its bias
export const sizeOf = (R, k) => (2 * R) * R + 2 * R + R * (2 * R) + R + k * R + k;
// a layer's units put in another order, and each then scaled: on its way in by its scale, on its way out by one over it
function shuffledPlain(layers, plan) {
  const L = layers.map(([rows, bias, act]) => [rows.map((row) => row.map(frac)), bias.map(frac), act]);
  for (const l of [0, 1]) {
    const order = plan.order[l], scales = plan.scales[l].map(frac);
    L[l][0] = order.map((u) => L[l][0][u]); L[l][1] = order.map((u) => L[l][1][u]);
    L[l + 1][0] = L[l + 1][0].map((row) => order.map((u) => row[u]));
    scales.forEach((by, v) => {
      L[l][0][v] = L[l][0][v].map((w) => mul(w, by)); L[l][1][v] = mul(L[l][1][v], by);
      for (const row of L[l + 1][0]) row[v] = mul(row[v], [by[1], by[0]]);
    });
  }
  return L.map(([rows, bias, act]) => [rows.map((row) => row.map(textOf)), bias.map(textOf), act]);
}
const sameLayers = (a, b) => a.length === b.length && a.every(([rows, bias, act], l) => act === b[l][2] && bias.length === b[l][1].length && bias.every((v, i) => v === b[l][1][i]) && rows.length === b[l][0].length && rows.every((row, u) => row.length === b[l][0][u].length && row.every((w, i) => w === b[l][0][u][i])));

// n log2 n, and the whole number n^n it is the logarithm of
const nlogn = (v) => (v > 1 ? v * Math.log2(v) : 0);
const power = (v) => (v > 1 ? BigInt(v) ** BigInt(v) : 1n);
// The next rule, counted in plain numbers: for each word some unanswered sentence holds, what is left to tell of the
// parts once it is known whether a sentence holds it (N times the entropy that remains, the less the better). Floats
// find the words that may be best; where more than one may be, whole numbers settle it: the entropy left is the
// logarithm of one product of powers n^n over another, and two such are compared by multiplying across. A word that
// tells nothing (the sentences holding it are of the parts in the shares all the unanswered are) is no rule. Gives
// [column, part, gain in bits] or null.
export function suggestPlain(X, part, k, T, among, rules) {
  const { hold, total, open: N } = tables(X, part, k, T, rules, among);
  if (!N) return null;
  const cand = [];
  for (let c = 0; c < T; c++) {
    let sum = 0, tells = false, left = 0;
    for (let j = 0; j < k; j++) sum += hold[c * k + j];
    if (!sum) continue;
    for (let j = 0; j < k; j++) { const v = hold[c * k + j]; if (v * N !== sum * total[j]) tells = true; left -= nlogn(v) + nlogn(total[j] - v); }
    if (tells) cand.push([c, left + nlogn(sum) + nlogn(N - sum), sum]);
  }
  if (!cand.length) return null;
  const least = Math.min(...cand.map((x) => x[1])), near = cand.filter((x) => x[1] <= least + 1e-6 * Math.max(1, Math.abs(least)));
  // the entropy left for a word, exactly: the logarithm of top over bottom
  const exact = ([c, , sum]) => { let top = power(sum) * power(N - sum), bottom = 1n; for (let j = 0; j < k; j++) { const v = hold[c * k + j]; bottom *= power(v) * power(total[j] - v); } return [top, bottom]; };
  let best = near[0];
  if (near.length > 1) {
    // words that hold the same sentences of each part are one case, counted once
    const seen = new Map();
    let bestE = null;
    for (const x of near) {
      const key = Array.from(hold.subarray(x[0] * k, x[0] * k + k)).join(",");
      if (!seen.has(key)) seen.set(key, exact(x));
      const e = seen.get(key);
      if (bestE === null || e[0] * bestE[1] < bestE[0] * e[1]) { bestE = e; best = x; }
    }
  }
  let prior = nlogn(N);
  for (let j = 0; j < k; j++) prior -= nlogn(total[j]);
  return [best[0], leading(hold, best[0], k), (prior - best[1]) / N];
}
function suggestListPlain(X, part, k, T, among, most) {
  const rules = [], gains = [];
  while (rules.length < most) {
    const next = suggestPlain(X, part, k, T, among, rules);
    if (!next) break;
    rules.push([next[0], next[1]]);
    gains.push(next[2]);
  }
  return { rules, def: restPart(X, part, k, T, rules, among), gains };
}
const sameRules = (a, b) => !!a && !!b && a.def === b.def && a.rules.length === b.rules.length && a.rules.every(([c, to], i) => c === b.rules[i][0] && to === b.rules[i][1]);

// The play counted again, in plain numbers and with nothing of fastwsp's. Says whether the parts, the terms and the
// hands are the text's and the draws' (parts); whether the list suggested is the one counted here, each rule's gain
// inside the library's two ends (suggested); whether each sentence is answered by the rule the list answers it by,
// and the sums are right (answers); whether the network, run here weight by weight in exact fractions at every way
// its words can stand, gives the outputs the library tabulated and at each the list's answer, and has the weights
// the size law says (network); whether what was read back is the list, word for word (read); whether the shuffle is
// the draws', its weights the ones counted here, its outputs the compiled network's at every point (shuffle); and
// whether each sentence held out is given the part the list suggested without its hand, and counting without it,
// give it (held), with the test's sums and its chance right (score).
export function check(W, r) {
  const same = (a, b) => a.length === b.length && Array.from(a).every((x, i) => x === b[i]);
  const P = partsOf(W, r.asked), n = W.sentences.length, cols = colsOf(W), T = cols.length;
  if (!P.k || !T) return { parts: r.k === 0 && r.hand.length === 0, suggested: r.suggested === null, answers: r.fired.length === 0 && r.tally === null, network: r.net === null && r.table === null, read: r.read === null, shuffle: r.shuffled === null, held: r.tests === null, score: r.tests === null };
  const k = P.k, part = parted(P.starts, n), hand = dealt(P.starts, n, (s) => plainDraw(SEED, HANDS, s));
  const parts = r.k === k && r.by === P.by && r.n === n && r.terms === T && r.all === W.terms.length && same(r.starts, P.starts) && same(r.cols, cols) && same(r.hand, hand);
  const X = sparse(W, cols, hand), all = Uint32Array.from({ length: n }, (_, s) => s);
  const S = suggestListPlain(X, part, k, T, all, SUGGESTED);
  const suggested = sameRules(r.suggested, S) && r.suggested.gains.length === S.gains.length && S.gains.every((g, i) => g >= r.suggested.gains[i][0] - 1e-9 && g <= r.suggested.gains[i][1] + 1e-9);
  // the list in force: well made, and what it does on every sentence
  const L = r.list, R = L.rules.length, made = fit(L, T, k);
  const at = fired(X, T, L.rules), tally = tallyOf(at, part, L);
  const answers = !!made && made.rules.length === R && made.def === L.def && L.def >= 0 && same(r.fired, at) && r.tally.right === tally.right && same(r.tally.rest, tally.rest) && r.tally.rules.length === R && r.tally.rules.every((x, i) => same(x, tally.rules[i]));
  let network = R ? !!r.net && !!r.table : r.net === null && r.table === null && r.agrees === null, read = R ? !!r.read : r.read === null, shuffle = r.shuffle > 0 ? !!r.shuffled && R > 0 : r.shuffled === null;
  if (R && network) {
    const layers = r.net.layers, sizes = layers.map(([rows, bias]) => [rows.length, rows[0]?.length, bias.length]);
    network = layers.length === 3 && same(sizes.flat(), [2 * R, R, 2 * R, R, 2 * R, R, k, R, k]) && same(layers.map((l) => l[2]), ["relu", "relu", "linear"]) && r.net.params === sizeOf(R, k) && r.net.law === sizeOf(R, k) && r.table.length === (1 << R) * k && r.agrees === "1";
    if (network) {
      const own = readLayers(layers), moved = shuffle && r.shuffled ? readLayers(r.shuffled.layers) : null;
      if (moved) {
        const plan = shuffling(R, (i) => plainDraw(r.shuffle, SHUFFLE, i)), S2 = r.shuffled;
        let differ = 0;
        layers.forEach(([rows, bias], l) => { rows.forEach((row, u) => row.forEach((w, i) => { if (w !== S2.layers[l]?.[0]?.[u]?.[i]) differ++; })); bias.forEach((b, u) => { if (b !== S2.layers[l]?.[1]?.[u]) differ++; }); });
        shuffle = same(S2.order[0], plan.order[0]) && same(S2.order[1], plan.order[1]) && same(S2.scales[0], plan.scales[0]) && same(S2.scales[1], plan.scales[1]) && sameLayers(S2.layers, shuffledPlain(layers, plan)) && S2.same === true && S2.moved === differ
          && !!S2.structure && S2.structure.same === true && S2.structure.text === listText(L) && (S2.position === null || S2.position.text === listText(L)) && (S2.canonical === null || S2.canonical === 0);
      }
      for (let p = 0; p < 1 << R && network; p++) {
        const x = pointAt(p, R), outs = runAt(own, x);
        if (leads(outs) !== answerAt(L, x) || !outs.every((v, c) => v[1] === 1n && Number(v[0]) === r.table[p * k + c])) network = false;
        // the shuffled network, run the same way, gives the same outputs to the last fraction
        if (moved && shuffle && !runAt(moved, x).every((v, c) => v[0] === outs[c][0] && v[1] === outs[c][1])) shuffle = false;
      }
    }
    read = !!r.read && !!r.read.structure && r.read.structure.same === true && r.read.structure.text === listText(L) && !!r.read.position && r.read.position.text === listText(L);
  }
  // the test: each hand's list suggested here from the others, and counting on the others
  const T5 = r.tests;
  let held = !!T5 && T5.lists.length === FOLDS, score = held;
  if (held) {
    const byList = new Int8Array(n).fill(-1), byCount = new Int8Array(n).fill(-1);
    for (let h = 0; h < FOLDS; h++) {
      const out = [], rest = [];
      for (let s = 0; s < n; s++) (hand[s] === h ? out : rest).push(s);
      if (!out.length) { if (T5.lists[h] !== null) held = false; continue; }
      const list = suggestListPlain(X, part, k, T, rest, SUGGESTED), fire = fired(X, T, list.rules, out), by = countedPlain(X, part, rest, out, k, T);
      if (!sameRules(T5.lists[h], list)) held = false;
      out.forEach((s, i) => { byList[s] = fire[i] < list.rules.length ? list.rules[fire[i]][1] : list.def; byCount[s] = by[i]; });
    }
    held &&= same(T5.held, byList) && same(T5.heldCounted, byCount);
    const tally5 = (v) => { let ok = 0; for (let s = 0; s < n; s++) if (v[s] === part[s]) ok++; return [ok, n - ok]; };
    let wins = 0, losses = 0;
    for (let s = 0; s < n; s++) { const a = byList[s] === part[s], b = byCount[s] === part[s]; if (a && !b) wins++; if (!a && b) losses++; }
    const p = mcnemarPlain(wins, losses);
    score = same([T5.rules.right, T5.rules.wrong], tally5(byList)) && same([T5.counted.right, T5.counted.wrong], tally5(byCount)) && T5.wins === wins && T5.losses === losses && (T5.exact === null || T5.exact === p) && within(p, T5.lo, T5.hi);
  }
  return { parts, suggested, answers, network, read, shuffle, held, score };
}

// ---------------------------------------------------------------- what the page shows
// the part a sentence of the text is in
export const partAt = (r, s) => { let c = 0; while (c + 1 < r.k && r.starts[c + 1] <= s) c++; return c; };
// what the page keeps of a run to have a part of it run again: the sentences as the play takes them, and each one's part
export const kept = (W, r) => ({ X: sparse(W, r.cols, r.hand), part: parted(r.starts, r.n), k: r.k, T: r.terms });
// For each column, of the sentences the list's rules leave unanswered: how many hold it, and the part most of those
// are of with how many of them are of it (for a word's ring in the list: what a rule made of it would do).
export function worth(g, list) {
  const all = Uint32Array.from({ length: g.X.length }, (_, s) => s), { hold, open } = tables(g.X, g.part, g.k, g.T, list.rules, all);
  const holds = new Uint32Array(g.T), to = new Uint8Array(g.T), right = new Uint32Array(g.T);
  for (let c = 0; c < g.T; c++) { let sum = 0; for (let j = 0; j < g.k; j++) sum += hold[c * g.k + j]; holds[c] = sum; to[c] = leading(hold, c, g.k); right[c] = hold[c * g.k + to[c]]; }
  return { holds, to, right, open };
}
// the point a sentence stands at among the ways the list's words can stand: word i held where bit R - 1 - i is set
export function pointOf(g, list, s) {
  const has = new Set(g.X[s].c), R = list.rules.length;
  let p = 0;
  for (let i = 0; i < R; i++) if (has.has(list.rules[i][0])) p |= 1 << (R - 1 - i);
  return p;
}

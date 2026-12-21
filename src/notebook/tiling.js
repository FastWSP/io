// TextTiling (LEX-TEXTTILING, LEX-TEXTTILING-DEPTH) as the notebook's run hands it to fastwsp: a text made into tokens,
// and the page's own second count of what fastwsp gives back, in exact whole numbers: each gap's cosine against its
// floor, then the depth stage's smoothing, depths and boundaries, step by step as the library's documentation sets them
// out. Shared by the Worker, the page and the tests, so all three tokenise one way.

// Hearst's (1997) sizes: token-sequences of 20, blocks of 6 sequences a side, one round of smoothing over a gap each
// side, boundaries at least 3 sequences apart; the cosines at 16 binary places
export const W = 20, K = 6, F = 16, WIDTH = 2, ROUNDS = 1, APART = 3;
// the cutoffs a reader can switch between: Hearst's two, and a fixed depth, a quarter of the scale
export const CUTOFFS = [
  { id: "liberal", name: "liberal: deeper than the mean less one deviation" },
  { id: "conservative", name: "conservative: the mean less half a deviation" },
  { id: String(2 ** (F - 2)), name: "a fixed depth of a quarter" },
];

// four passages run together with nothing to mark where one ends: the run has to find the seams from the words alone
export const PIECES = [
  "To bake a loaf of bread you need flour, water, salt and yeast. Mix the flour and the water first and let the dough rest, so the flour drinks the water. Then add the salt and the yeast and knead the dough until it is smooth and springs back when pressed. The yeast eats the sugars in the flour and breathes out gas, and the gas fills the dough with small pockets, so the dough rises. Shape the dough into a loaf, let it rise again in a warm place, and slash the top with a sharp knife. Bake the loaf in a hot oven. The crust browns as the sugars in the dough cook, and the steam inside the loaf sets the crumb. A loaf is done when it sounds hollow when tapped underneath. Let the bread cool before you slice it, since the crumb is still setting as the steam leaves the loaf.",
  "Twice a day the sea climbs the beach and twice a day it falls back. The tide follows the moon. The moon pulls on the water of the ocean, and the water on the side of the earth nearest the moon bulges toward it, while a second bulge forms on the far side. As the earth turns, a coast passes through both bulges, so most coasts see two high tides and two low tides each day. The sun pulls too, more weakly. When the sun and the moon line up, at new moon and full moon, their pulls add and the tides run high and low: these are spring tides. When they pull at right angles, at the quarter moons, the tides are small: neap tides. The shape of a coast matters as much as the moon. In a narrow bay the sea piles up and the tide can rise many metres, while round an island in the open ocean the sea may rise only a little.",
  "A hive of honey bees is a family of one queen, a few hundred drones and tens of thousands of workers. The queen lays the eggs, up to two thousand a day in summer. The workers do everything else. Young workers clean the cells of the comb and feed the larvae; older workers build comb from wax they make in their own bodies, guard the entrance of the hive, and at last fly out to forage. A forager visits flowers for nectar and pollen. Back in the hive she dances on the comb: the angle of her dance tells the other bees the direction of the flowers, and its length tells them how far to fly. The bees turn nectar into honey by fanning it with their wings until most of its water leaves it, and then they seal each cell of honey with a cap of wax. The honey feeds the hive through the winter, when no flowers bloom.",
  "A dry stone wall is built without mortar. The stones hold each other in place by their weight and by the way they are laid. A builder starts with a trench and sets the largest stones in it as the foundation of the wall. The wall is built as two faces that lean slightly in toward each other, and the gap between the faces is packed with small stones, the hearting, so the faces cannot fall inward. Each stone is laid across the joint between two stones below it, one on two and two on one, so no joint runs straight up the wall. Long through stones are laid across the whole width of the wall at intervals to tie the two faces together. Along the top, a row of cope stones set on edge locks the wall and sheds the rain. A wall built well can stand for two hundred years with no repair.",
];
export const SAMPLE = PIECES.join(" ");

// Hearst's stop words count towards a sequence's size and not towards its similarity; these are common English ones
const STOP = new Set(("a an the and or but of to in on at by for with as is are was were be been it its this that these those " +
  "from into when while so then each one two up no not most many more how what their her his she he they them there which who " +
  "you your can may only back after before again until since both all any some through without between other own out too do " +
  "does far much if than also just very over under about").split(" "));
// a term: the word in lower case, a plural's final s dropped (the run's own choice: which words are terms is the caller's)
export const term = (w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
const WORD = /[\p{L}\p{N}]+(?:['’]\p{L}+)?/gu;

// the words of a text in order, where each begins in it, and each one's token: its term's number, or null for a stop word
export function tokenise(text) {
  const found = [...text.matchAll(WORD)], words = found.map((m) => m[0]), at = found.map((m) => m.index);
  const terms = new Map();
  const tokens = words.map((w) => {
    const l = w.toLowerCase();
    if (STOP.has(l)) return null;
    const t = term(l);
    if (!terms.has(t)) terms.set(t, terms.size);
    return terms.get(t);
  });
  return { words, at, tokens, terms: terms.size };
}
// where each passage of the sample begins, in words
export const STARTS = PIECES.reduce((at, p, i) => (i ? [...at, at[i - 1] + (PIECES[i - 1].match(WORD) || []).length] : [0]), []);

// ---------------------------------------------------------------- the page's own count, in exact whole numbers
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const Q = (n, d = 1n) => { if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return [n / g, d / g]; };
const add = ([a, b], [c, d]) => Q(a * d + c * b, b * d);
const sub = ([a, b], [c, d]) => Q(a * d - c * b, b * d);
const mul = ([a, b], [c, d]) => Q(a * c, b * d);
const cmp = ([a, b], [c, d]) => { const x = a * d - c * b; return x < 0n ? -1 : x > 0n ? 1 : 0; };
export const text = ([n, d]) => (d === 1n ? `${n}` : `${n}/${d}`);
const read = (s) => { const [n, d = "1"] = String(s).split("/"); return Q(BigInt(n), BigInt(d)); };

// gap i's two blocks: the K sequences ending at sequence i and the K starting at i + 1, cut short at either end
export function blocks(n, i, w = W, k = K) {
  const seqs = Math.ceil(n / w);
  return { left: [Math.max(0, i - k + 1) * w, (i + 1) * w], right: [(i + 1) * w, Math.min(seqs, i + 1 + k) * w > n ? n : Math.min(seqs, i + 1 + k) * w] };
}
// each score fastwsp gave, held to its definition: c = ⌊cos · 2^f⌋ exactly when c²·na·nb ≤ dot²·2^(2f) < (c + 1)²·na·nb,
// and 0 where a block holds no term; the gaps whose score does not hold, by number
export function checkScores(tokens, scores, w = W, k = K, f = F) {
  const bad = [], seqs = Math.ceil(tokens.length / w);
  if (scores.length !== Math.max(0, seqs - 1)) return [-1];
  scores.forEach((s, i) => {
    const { left, right } = blocks(tokens.length, i, w, k);
    const count = ([a, b]) => { const m = new Map(); for (let j = a; j < b; j++) if (tokens[j] !== null) m.set(tokens[j], (m.get(tokens[j]) || 0n) + 1n); return m; };
    const L = count(left), R = count(right);
    let dot = 0n, na = 0n, nb = 0n;
    for (const [t, c] of L) { na += c * c; if (R.has(t)) dot += c * R.get(t); }
    for (const c of R.values()) nb += c * c;
    const c = BigInt(s);
    const holds = na === 0n || nb === 0n ? c === 0n : c * c * na * nb <= dot * dot * (1n << BigInt(2 * f)) && dot * dot * (1n << BigInt(2 * f)) < (c + 1n) * (c + 1n) * na * nb;
    if (!holds) bad.push(i);
  });
  return bad;
}
// the depth stage, as lex::tile's documentation sets it out: smoothing, depths, valleys, the cutoff by squares, spacing
export function depthStage(scores, cutoff, width = WIDTH, rounds = ROUNDS, apart = APART) {
  let s = scores.map(read);
  const n = s.length, h = width / 2;
  for (let r = 0; r < rounds && h > 0; r++) {
    s = s.map((_, i) => { let sum = [0n, 1n], c = 0; for (let j = Math.max(0, i - h); j <= Math.min(n - 1, i + h); j++) { sum = add(sum, s[j]); c++; } return mul(sum, [1n, BigInt(c)]); });
  }
  const depths = [], valley = [];
  for (let i = 0; i < n; i++) {
    let l = i, r = i;
    while (l > 0 && cmp(s[l - 1], s[l]) >= 0) l--;
    while (r < n - 1 && cmp(s[r + 1], s[r]) >= 0) r++;
    const up = [cmp(s[l], s[i]) > 0, cmp(s[r], s[i]) > 0];
    depths.push(add(sub(s[l], s[i]), sub(s[r], s[i])));
    valley.push((up[0] && up[1]) || (i === 0 && up[1]) || (i === n - 1 && up[0]));
  }
  const N = [BigInt(n), 1n];
  const S = depths.reduce(add, [0n, 1n]), V = sub(mul(N, depths.reduce((a, d) => add(a, mul(d, d)), [0n, 1n])), mul(S, S));
  const c2 = cutoff === "liberal" ? [1n, 1n] : cutoff === "conservative" ? [1n, 4n] : null;
  const exceeds = (d) => {
    if (!c2) return cmp(d, read(cutoff)) > 0;
    const x = sub(S, mul(N, d));
    return cmp(x, [0n, 1n]) < 0 || cmp(mul(x, x), mul(c2, V)) < 0;
  };
  const candidates = depths.map((d, i) => ({ d, i })).filter(({ d, i }) => valley[i] && exceeds(d));
  candidates.sort((a, b) => cmp(b.d, a.d) || a.i - b.i);
  const taken = [];
  for (const { i } of candidates) if (taken.every((b) => Math.abs(b - i) >= apart)) taken.push(i);
  return { smoothed: s.map(text), depths: depths.map(text), boundaries: taken.sort((a, b) => a - b) };
}

// ---------------------------------------------------------------- the cuts scored against where the passages join
// Pk and WindowDiff (STAT-PK, STAT-WINDOWDIFF; Pevzner and Hearst, 2002) count in units, and here a unit is a
// token-sequence, as TextTiling's gaps are: the seam between sequence j - 1 and sequence j is gap j - 1, after word
// j·W, and a passage that begins inside a sequence joins at the gap nearest its first word, a tie going to the later
export const seamGaps = (starts, units) => [...new Set(starts.filter((s) => s > 0).map((s) => Math.round(s / W) - 1))]
  .filter((g) => g >= 0 && g < units - 1).sort((a, b) => a - b);
// the probe: half the reference's mean segment, N/(2(B + 1)) for B seams, as the two papers take it; they give no
// rounding and the library takes none, so the run takes the nearest whole number of sequences, a half going up
export const probeOf = (units, reference) => Math.min(units - 1, Math.max(1, Math.round(units / (2 * (reference.length + 1)))));
// the page's own count, probe by probe, where the library counts from change to change: probe i has its two ends at
// units i and i + k, so the gaps between them are i to i + k - 1; Pk asks whether both segmentations put a boundary
// between the ends, WindowDiff whether both put as many
export function probeCount(units, reference, hypothesis, k) {
  const probes = units - k, inside = (b, i) => b.filter((g) => g >= i && g < i + k).length;
  let pk = 0, wd = 0;
  for (let i = 0; i < probes; i++) {
    const r = inside(reference, i), h = inside(hypothesis, i);
    if ((r > 0) !== (h > 0)) pk++;
    if (r !== h) wd++;
  }
  return { probes, pkPenalties: pk, windowDiffPenalties: wd, pk: text(Q(BigInt(pk), BigInt(probes))), windowDiff: text(Q(BigInt(wd), BigInt(probes))) };
}

import { ground } from "@fastwsp/fastwsp";
const { Vocabulary, fnv1a64, hashedCounts } = ground.lex;

const tokens = ["bound", "branch", "bound", "drop", "win"];
const show = (v, sign) =>
  v.map(([s, n]) => `${s}:${sign && n >= 0 ? "+" : ""}${n}`).join(", ");
// the hashing trick: one 64-bit FNV-1a hash of each token gives its slot and its sign;
// only the slots it touches are kept
console.log("fnv1a64('bound') =", String(fnv1a64(new TextEncoder().encode("bound"))));
console.log("signed, 8 slots:", show(hashedCounts(tokens, 8), true));
console.log("unsigned, 8 slots:", show(hashedCounts(tokens, 8, false), false));
console.log("2^16 slots:", show(hashedCounts(tokens, 2 ** 16), true));

// or counts over a vocabulary handed in, its own text and digest,
// with the tokens it does not hold counted
const vocabulary = new Vocabulary(["branch", "bound", "drop"]);
const { counts, outside } = vocabulary.counts(tokens);
const digest = vocabulary.digest();
console.log(
  `over branch, bound, drop: [${counts.join(", ")}], ${outside} outside; ` +
    `digest ${digest.slice(0, 16)}...`,
);

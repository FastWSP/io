import { ground } from "@fastwsp/fastwsp";
const { Vocabulary, fnv1a64, hashedCounts } = ground.lex;

const tokens = ["bound", "branch", "bound", "drop", "win"];
const signed = (n) => (n < 0 ? `${n}` : `+${n}`);
// the hashing trick: one 64-bit FNV-1a hash of each token gives its slot and its sign; only the slots it touches are kept
console.log("fnv1a64('bound') =", String(fnv1a64(new TextEncoder().encode("bound"))));
console.log("signed, 8 slots:", hashedCounts(tokens, 8).map(([s, n]) => `${s}:${signed(n)}`).join(", "));
console.log("unsigned, 8 slots:", hashedCounts(tokens, 8, false).map(([s, n]) => `${s}:${n}`).join(", "));
console.log("2^16 slots:", hashedCounts(tokens, 2 ** 16).map(([s, n]) => `${s}:${signed(n)}`).join(", "));

// or counts over a vocabulary handed in, its own text and digest, with the tokens it does not hold counted
const vocabulary = new Vocabulary(["branch", "bound", "drop"]);
const { counts, outside } = vocabulary.counts(tokens);
console.log(`over branch, bound, drop: [${counts.join(", ")}], ${outside} outside; digest ${vocabulary.digest().slice(0, 16)}...`);

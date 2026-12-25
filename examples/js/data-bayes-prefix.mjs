import { make } from "@fastwsp/fastwsp";
const { NaiveBayesFold, BayesPrefix, bayesPrefix, verifyBayesPrefix } = make.data;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// what a checker says: that it holds, or its first reason
const verdict = (reasons) => (reasons.length ? `fails: ${reasons[0]}` : "holds");

// a village newsletter's letters, read out a word at a time: is this one about the
// garden or the kitchen? A word is its number in this list; the fold counts the first
// six, and "dear", the seventh, is a word it never counted
const words = ["seed", "soil", "rose", "flour", "oven", "jam", "dear"];
const classes = ["garden", "kitchen"];
const garden = [[0, 1, 2], [0, 0, 1], [2, 1, 2], [0, 2]];
const kitchen = [[3, 4], [3, 5, 5], [4, 5, 3], [5, 4]];
const fold = new NaiveBayesFold(6, classes.length);
for (const d of garden) fold.add(d, 0);
for (const d of kitchen) fold.add(d, 1);
// where a prefix ends, in the letter's own words, and which class it proves ahead
const told = (p, letter) => {
  if (p.words === undefined) return `no prefix of the ${p.total} words`;
  const said = letter.slice(0, p.words).map((w) => words[w]).join(" ");
  return `after ${p.words} of ${p.total}, "${said}": ${classes[p.leader]} ahead`;
};

// a letter, and the fewest of its words after which garden is proved ahead by odds of
// 8: each score is held as [score, score + width), and a lead counts only past the width
const letter = [0, 2, 5, 1, 2, 0];
console.log(`the letter: ${letter.map((w) => words[w]).join(" ")}`);
const eight = bayesPrefix(fold, letter, 8, 16);
console.log(`odds 8 at 16 places: ${told(eight, letter)}`);
const scores = `${eight.leaderScore} and ${eight.runnerUpScore}`;
const lead = `lead ${eight.provedLead}, bar ${eight.bar}`;
console.log(`  scores ${scores}, width ${eight.width}; ${lead}`);
// the real odds after each word, to a tenth, from the fold's own counts: the ratio of the
// classes' documents, times each word's (1 + its count) / (6 + the class's words) in one
// over the other
const weight = (c, w) => (1 + fold.count(c, w)) / (fold.terms + fold.tokens[c]);
let exact = fold.documents[0] / fold.documents[1];
const odds = letter.map((w) => (exact *= weight(0, w) / weight(1, w)).toFixed(1));
console.log(`  the real odds word by word: ${odds.join(", ")}`);
// here higher odds take more of the letter, though no law says they must, and past what
// the whole letter holds there is none
for (const o of [32, 128, 512]) {
  console.log(`odds ${o}: ${told(bayesPrefix(fold, letter, o, 16), letter)}`);
}
// "fewest" is the fewest the enclosure proves: at fewer binary places each score is held
// more loosely, and at 0 a unit is a whole bit, the width two units a word
for (const places of [16, 4, 0]) {
  const p = bayesPrefix(fold, letter, 64, places);
  console.log(`odds 64 at ${places} places: ${told(p, letter)}`);
}
// a word the fold never counted moves no score: it moves only where the prefix ends
const dear = [6, ...letter];
const withDear = bayesPrefix(fold, dear, 8, 16);
const pairs = [withDear, eight].map((p) => `${p.leaderScore} ${p.runnerUpScore}`);
const same = pairs[0] === pairs[1];
console.log(`with "dear" first: ${told(withDear, dear)}; the same scores: ${same}`);

// the answer is its own certificate: its text, its bytes and its SHA-256
const lines = eight.text().trimEnd().split("\n");
console.log(`its text: ${lines.slice(0, 3).join("; ")}; ... ${lines.slice(-1)}`);
console.log(`${eight.bytes().length} bytes, digest ${eight.digest().slice(0, 16)}`);
// the checker forms each score again from the fold's counts, calling nothing of the method
console.log(`the answer: ${verdict(verifyBayesPrefix(fold, letter, eight))}`);
const early = new BayesPrefix(
  eight.odds, eight.fracBits, eight.bar, eight.total, eight.words - 1, eight.known - 1,
  eight.leader, eight.runnerUp, eight.leaderScore, eight.runnerUpScore,
);
console.log(`a word sooner: ${verdict(verifyBayesPrefix(fold, letter, early))}`);

// refused: odds below 1, more than 48 binary places, and a fold of one class
console.log(`odds 1/2: ${refusal(() => bayesPrefix(fold, letter, "1/2", 16))}`);
console.log(`49 places: ${refusal(() => bayesPrefix(fold, letter, 8, 49))}`);
const alone = new NaiveBayesFold(6, 1);
alone.add(garden[0], 0);
console.log(`one class: ${refusal(() => bayesPrefix(alone, letter, 8, 16))}`);
for (const value of [eight, withDear, early, alone, fold]) value.free();

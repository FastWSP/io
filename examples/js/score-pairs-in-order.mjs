import { measure } from "@fastwsp/fastwsp";
const { PairsFold, PairsInOrder, checkPairs, pairsInOrder } = measure.score;

// what a refusal says, or whether the claim holds
const verdict = (run) => {
  try {
    return run() ? "holds" : "does not hold";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// a mail filter's points for a week, Monday to Wednesday and then Thursday and Friday: the
// mail that was spam should score above the rest
const spam = [[7, 9, 4, 9], [6, 3]];
const rest = [[2, 4, 1, 3, 5], [4, 2, 6]];
const foldOf = (high, low) => {
  const fold = new PairsFold();
  for (const s of high) fold.addHigh(s);
  for (const s of low) fold.addLow(s);
  return fold;
};
const [high, low] = [spam.flat(), rest.flat()];
const whole = foldOf(high, low), week = whole.result();
const counts = (p) => `above in ${p.greater}, level in ${p.tied}, below in ${p.less}`;
const sides = `${week.high} spam and ${week.low} other`;
console.log(`${sides}: ${week.high * week.low} pairs, ${counts(week)}`);
console.log(`  share in order ${week.share}, a level pair counted a half`);
const bytes = week.bytes();
console.log(`  ${bytes.length} bytes, digest ${week.digest().slice(0, 16)}`);

// the week's two parts folded apart and merged, in either order: the same as the whole
const [early, late] = [0, 1].map((k) => foldOf(spam[k], rest[k]));
const [lateFirst, earlyAgain] = [1, 0].map((k) => foldOf(spam[k], rest[k]));
early.merge(late);
lateFirst.merge(earlyAgain);
const merged = [early.result(), lateFirst.result()];
const digests = merged.map((p) => p.digest().slice(0, 16));
console.log(`the two parts merged, either way: digest ${digests.join(" and ")}`);
// the sides swapped: the pairs in order and those the wrong way change places
const swapped = pairsInOrder(low, high);
console.log(`  the sides swapped: share ${swapped.share}, ${counts(swapped)}`);
// every point doubled and 1 added: only the order of the points is read
const moved = pairsInOrder(high.map((s) => 2 * s + 1), low.map((s) => 2 * s + 1));
console.log(`  every point doubled and 1 added: ${counts(moved)}`);

// the checker counts every pair itself, within a budget, and calls nothing of the fold
const pairs = high.length * low.length;
const checked = verdict(() => checkPairs(high, low, week, pairs));
console.log(`  the counts checked pair by pair: ${checked}`);
const [above, level] = [BigInt(week.greater) + 1n, BigInt(week.tied) - 1n];
const forged = new PairsInOrder(above, level, week.less, week.high, week.low);
const caught = verdict(() => checkPairs(high, low, forged, pairs));
console.log(`  a level pair claimed as above: ${caught}`);
const spent = verdict(() => checkPairs(high, low, week, pairs - 1));
console.log(`  a pair past the budget: ${spent}`);

// Mann and Whitney's arrangement of p. 60, x1x2x3x4x5y1x6y2y3y4y5y6, read as places:
// with no place shared, the pairs in order are their U
const x = [1, 2, 3, 4, 5, 7];
const y = [6, 8, 9, 10, 11, 12];
const mw = pairsInOrder(x, y);
const u = `U = ${mw.greater} of ${mw.high * mw.low}, ${mw.tied} level`;
console.log(`Mann and Whitney's example: ${u}`);

// refused: counts that do not add up to the pairs; and no mail at all has no share
console.log(`counts that do not add up: ${verdict(() => new PairsInOrder(30, 5, 12, 6, 8))}`);
const none = pairsInOrder([], []);
console.log(`no mail at all: ${none.share ?? "no share"}`);
for (const v of [whole, week, early, late, lateFirst, earlyAgain, ...merged]) v.free();
for (const v of [swapped, moved, forged, mw, none]) v.free();

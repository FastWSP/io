import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Association, PairFold } = ground.tally;

// Church and Hanks's sentence: "from" follows "prohibited" twice within a window of five.
const words = "Library workers were prohibited from saving books from this heap of ruins";
const fold = new PairFold(4, 1000);
fold.push(words.split(" "));
const a = Association.of(fold, "prohibited", "from");
assert.deepEqual([a.pair(), a.first(), a.second(), a.tokens()], [2, 1, 2, 12]);
assert.equal(a.ratio(), "12");
assert.ok(a.exceeds(3) && !a.exceeds(4)); // 2^3 < 12 < 2^4
// an end as a whole number of units of 2^-48, which it is
const units = (end) => {
  const [p, q = "1"] = end.split("/");
  assert.equal((BigInt(p) << 48n) % BigInt(q), 0n);
  return (BigInt(p) << 48n) / BigInt(q);
};
const [lower, upper] = a.information().map(units); // log₂ 12 = 3.58496…
assert.ok(lower < upper && upper - lower <= 16n); // at most 2^-44 apart
for (const value of [a, fold]) value.free();

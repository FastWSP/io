import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { PairFold, checkPairs } = ground.tally;

const whole = new PairFold(2, 100);
whole.push(["a", "b", "a", "b"]);
const pairs = [whole.pair("a", "b"), whole.pair("b", "a"), whole.pair("a", "a")];
assert.deepEqual(pairs, [2, 1, 1]);
assert.deepEqual([whole.count("a"), whole.tokens(), whole.entries()], [2, 4, 6]);

// Cut anywhere: the parts folded apart and merged are the whole, to the byte.
const left = new PairFold(2, 100);
left.push(["a", "b"]);
const right = new PairFold(2, 100);
right.push(["a", "b"]);
left.merge(right);
assert.equal(left.digest(), whole.digest());

// A cut is a place no pair crosses.
const cut = new PairFold(2, 100);
cut.push(["a", "b"]);
cut.cut();
cut.push(["a", "b"]);
assert.deepEqual([cut.pair("a", "b"), cut.pair("b", "a")], [2, 0]);
assert.ok(checkPairs(["a", "b", null, "a", "b"], 2, cut));
for (const fold of [whole, left, right, cut]) fold.free();

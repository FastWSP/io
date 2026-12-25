import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { PairFold, checkPairs } = ground.tally;

const marks = ["a", "b", null, "a"];
const fold = new PairFold(1, 10);
fold.push(["a", "b"]);
fold.cut();
fold.push(["a"]);
assert.ok(checkPairs(marks, 1, fold));
assert.ok(!checkPairs(marks, 2, fold)); // another reach
assert.ok(!checkPairs(["a", "b", "a"], 1, fold)); // no cut: (b, a) is a pair
fold.free();

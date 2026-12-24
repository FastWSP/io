import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { errorRate } = ground.align;

const reference = ["the", "cat", "sat", "on", "the", "mat"];
const hypothesis = ["the", "cat", "sat", "down", "on", "a", "mat"];
assert.equal(errorRate(reference, hypothesis, 56), "1/3");
assert.equal(errorRate(["a"], ["b", "c", "d"], 8), "3");
assert.throws(() => errorRate([], ["a"], 10));

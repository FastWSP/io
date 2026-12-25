import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { quantile } = measure.sample;

const sample = [1, 2, 4, 8, 16];
const q = quantile(sample, "3/4", 8);
assert.deepEqual([q.lowerIndex, q.upperIndex], [4n, 5n]);
assert.equal(q.weight, "1/3");
assert.equal(q.value, "32/3");
const first = quantile(sample, "3/4", 1);
assert.equal(first.value, "8");
assert.throws(() => quantile(sample, "3/4", 0));
q.free();
first.free();

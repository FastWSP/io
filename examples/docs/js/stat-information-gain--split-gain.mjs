import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { choose, splitGain } = measure.stat;

// Eleven items split two ways: 4^4 · 3^3 and 3^3 · 2^2 · 2^2 · 2^2 · 2^2 are both 6,912, so
// the two gains are equal exactly, and both are chosen.
const a = splitGain([4, 3, 1, 1, 1, 1]);
const b = splitGain([3, 2, 2, 2, 2]);
assert.equal(a.order(b), 0);
assert.deepEqual([...choose([a, b]).best], [0, 1]);
assert.ok(splitGain([11]).isZero);

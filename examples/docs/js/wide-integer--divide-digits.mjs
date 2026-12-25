import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { divideDigits } = ground.wide;

// 4096 by 257 in base 16: 15, remainder 241, after one correction and one add-back.
const d = divideDigits([0n, 0n, 0n, 1n], [1n, 0n, 1n], 4);
assert.deepEqual([[...d.quotient], [...d.remainder]], [[15n], [1n, 15n]]);
assert.deepEqual([d.corrections, d.addBacks], [1, 1]);
// The same step on 64-bit digits.
const wide = divideDigits([3n, 0n, 1n << 63n], [1n, 0n, 1n << 61n], 64);
const parts = [[...wide.quotient], [...wide.remainder], wide.addBacks];
assert.deepEqual(parts, [[3n], [0n, 0n, 1n << 61n], 1]);
assert.throws(() => divideDigits([4n], [1n], 2));
for (const value of [d, wide]) value.free();

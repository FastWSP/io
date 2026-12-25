import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { divideDigits } = ground.wide;

// 2051 by 513 in base 16, digits least significant first: 3, remainder 512.
const d = divideDigits([3n, 0n, 8n], [1n, 0n, 2n], 4);
assert.deepEqual([[...d.quotient], [...d.remainder]], [[3n], [0n, 0n, 2n]]);
assert.deepEqual([d.corrections, d.addBacks], [0, 1]);
d.free();

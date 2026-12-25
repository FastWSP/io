import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { proportion } = measure.sample;

const alpha = "1/20";
const limits = proportion(15, 30, alpha, 16, 64);
assert.equal(limits.bits, 16);
assert.equal(limits.lower, "10255/32768");
assert.equal(limits.upper, "22513/32768");
// Six limbs end after level 6: a coarser pair that holds the finer one.
const coarse = proportion(15, 30, alpha, 16, 6);
assert.equal(coarse.bits, 6);
assert.deepEqual([coarse.lower, coarse.upper], ["5/16", "11/16"]);
limits.free();
coarse.free();

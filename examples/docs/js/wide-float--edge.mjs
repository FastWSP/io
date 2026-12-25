import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { WideRational } = ground.wide;

const max = WideRational.parse(String(2n ** 128n - 1n), 64);
const nines = WideRational.parse("9".repeat(300), 64);
const huge = max.mul(nines);
assert.throws(() => huge.toF64("floor", "refuse"), { name: "Overflow" });
assert.equal(huge.toF64("floor", "extended"), Number.MAX_VALUE);
assert.equal(huge.toF64("ceiling", "extended"), Infinity);
assert.equal(huge.toF64("ceiling", "largest"), Number.MAX_VALUE);
// An edge is a word here, and one left out is "refuse".
assert.throws(() => huge.toF64("floor"), { name: "Overflow" });
for (const value of [max, nines, huge]) value.free();

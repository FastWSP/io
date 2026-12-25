import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { overlap } = ground.align;

const words = "a rose is a rose is a rose".split(" ");
const value = overlap(words, words, 4, 2n ** 64n - 1n);
// Five windows of four words, three of them different.
assert.deepEqual([value.firstWindows, value.firstDistinct, value.pairs], [5, 3, 9]);
assert.equal(value.resemblance(), "1");
// One token against one: two windows of width 1, two tokens to read.
const one = overlap(["a"], ["a"], 1, 2);
assert.throws(() => overlap(["a"], ["a"], 1, 1), { name: "OutsideDomain" });
for (const v of [value, one]) v.free();

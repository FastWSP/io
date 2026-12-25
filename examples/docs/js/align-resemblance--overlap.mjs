import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Overlap, overlap } = ground.align;

const [first, second] = [[..."ABCABBA"], [..."CBABAC"]];
const value = overlap(first, second, 2, 2n ** 64n - 1n);
const same = new Overlap(2, 7, 6, 5, 4, 2, 4);
assert.equal(value.text(), same.text());
assert.equal(value.resemblance(), "2/7");
assert.equal(
  value.text(),
  "overlap\nwidth 2\nfirst 7\nsecond 6\nfirst-distinct 5\nsecond-distinct 4\nshared 2\npairs 4\n"
);
value.check(first, second, 2n ** 64n - 1n);
for (const v of [value, same]) v.free();

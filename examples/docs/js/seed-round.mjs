import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { roundOnto } = ground.seed;

const [x, grid] = ["7/3", "1/2"];
const [first, second] = [0, 1].map((at) => roundOnto(x, grid, 7, "round", at));
assert.ok(first.up);
assert.ok(!second.up);
// On the grid, the value itself, and no word read.
const five = roundOnto("5", "1", 7, "round", 0);
assert.deepEqual([five.result, five.used], ["5", 0n]);
for (const v of [first, second, five]) v.free();

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rounded, roundOnto, verifyRounded } = ground.seed;

const r = roundOnto("7/3", "1/2", 7, "round", 0);
assert.deepEqual(verifyRounded(7, "round", r), []);
const down = new Rounded(r.x, r.grid, r.low, r.high, r.chance, 0n, 1n, false);
assert.ok(verifyRounded(7, "round", down).length > 0);
for (const v of [r, down]) v.free();

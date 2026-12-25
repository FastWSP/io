import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rounded, roundOnto } = ground.seed;

const r = roundOnto("7/3", "1/2", 7, "round", 0);
assert.deepEqual([r.low, r.high, r.chance], ["2", "5/2", "2/3"]);
assert.deepEqual([r.at, r.used, r.up, r.result], [0n, 1n, true, "5/2"]);
const again = new Rounded(r.x, r.grid, r.low, r.high, r.chance, r.at, r.used, r.up);
assert.ok(again.equals(r));
assert.equal(r.digest(), "4e7d34456166371adc1d6d55e16ec4f5c173f58a9109b8ebcc62a8d35326b6e1");
for (const v of [r, again]) v.free();

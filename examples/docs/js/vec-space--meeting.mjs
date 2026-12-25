import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Space, meet } = ground.vec;

const s = new Space(1024, "counts", "fnv1a64");
const zero = meet(s, [[3, 1], [5, 1]], s, [[3, 1], [5, -1]]);
assert.deepEqual([zero.shared, zero.first, zero.dot], [2, 3, "0"]);
assert.ok(!zero.isDisjoint);
const apart = meet(s, [[3, 1]], s, [[5, 1]]);
assert.ok(apart.isDisjoint && apart.dot === undefined);
for (const v of [s, zero, apart]) v.free();

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

// Two vectors of dimension 2: (3, 4) and (6, 8), which point the same way.
const v = ground.vec.Int8Vectors.fromI64(2, [3, 4, 6, 8]);
assert.deepEqual([v.length, v.dim], [2, 2]);
assert.equal(v.cosine(0, v, 1, 8), "256");

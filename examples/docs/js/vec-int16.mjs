import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Int16Vectors } = ground.vec;

// Two vectors of dimension 2: (3, 4) and (6, 8), which point the same way.
const v = Int16Vectors.fromI64(2, [3, 4, 6, 8]);
assert.deepEqual([...v.row(0)], [24575, 32767]);
assert.deepEqual(v.scale(0), [8388865, -36]);
assert.equal(v.cosine(0, v, 1, 8), "256");
v.free();

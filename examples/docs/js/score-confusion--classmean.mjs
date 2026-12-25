import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { confusion } = measure.score;

// Class 2 is never given, so its precision is none.
const t = confusion([0, 0, 1, 2], [0, 1, 1, 1], 3);
const m = t.meanPrecision();
assert.deepEqual([m.defined, m.classes], [2, 3]);
assert.equal(m.sum, "4/3");
assert.equal(m.overDefined, "2/3");
assert.equal(m.overAll, "4/9");
for (const value of [m, t]) value.free();

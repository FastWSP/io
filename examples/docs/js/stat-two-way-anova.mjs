import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { twoWay } = measure.stat;

// Each row adds 3 and each column 1: an additive table leaves no remainder.
const t = twoWay([[1, 2, 3], [4, 5, 6]]);
assert.deepEqual([t.ssRows, t.ssColumns, t.ssRemainder], ["27/2", "4", "0"]);
assert.equal(t.ssTotal, "35/2");
assert.deepEqual([t.dfRows, t.dfColumns, t.dfRemainder], [1, 2, 2]);

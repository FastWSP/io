import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { manyCoders, verifyManyCoders } = measure.stat;

// Three coders, two items: unanimous on the first, two against one on the second.
const table = [[3, 0], [2, 1]];
const v = manyCoders(table, 3);
assert.deepEqual([v.counts, v.agreeing], [[5, 1], 8]);
assert.deepEqual([v.observed, v.expected, v.pi], ["2/3", "13/18", "-1/5"]);
assert.deepEqual(verifyManyCoders(table, 3, v), []);
v.free();

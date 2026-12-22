import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { averagePrecision } = measure.rank;

// The TREC appendix's example: relevant at ranks 1, 2, 4 and 7, four relevant in all.
const g = [1, 1, 0, 1, 0, 0, 1];
const ap = averagePrecision(g, 4);
assert.equal(ap.exact, "93/112"); // (1 + 1 + 3/4 + 4/7) / 4
assert.ok(ap.bounds.contains("93/112"));
// A fifth relevant document never retrieved.
assert.equal(averagePrecision(g, 5).exact, "93/140");

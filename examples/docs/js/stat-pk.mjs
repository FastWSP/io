import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { segmentProbes } = measure.stat;

// Ten units; the reference has one boundary, after unit 4; the hypothesis puts two around it.
const p = segmentProbes(10, [4], [3, 5], 4);
assert.deepEqual([p.probes, p.pkPenalties, p.windowDiffPenalties], [6, 2, 4]);
// Pk misses the probes that cover two boundaries where the reference has one; WindowDiff not.
assert.deepEqual([p.pk, p.windowDiff], ["1/3", "2/3"]);

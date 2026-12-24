import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { verifyFeasible } = ground.lp;

// x ≤ 1 and x ≥ 1 have the point 1, so multipliers that only add them to 0 ≤ 0 prove nothing.
const rows = [[[1], 1], [[-1], -1]];
const forged = ["none", [1, 1]];
assert.deepEqual(
  verifyFeasible(rows, [false, false], forged),
  ["Σ y_r β_r = 0 and y uses no strict row"],
);
// With the first row strict the same multipliers say 0 < 0, and they hold.
assert.deepEqual(verifyFeasible(rows, [true, false], forged), []);

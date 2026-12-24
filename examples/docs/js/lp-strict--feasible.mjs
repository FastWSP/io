import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { feasible } = ground.lp;

// x < 1 and x ≥ 1: the two rows, added, say 0 < 0.
const rows = [[[1], 1], [[-1], -1]];
const answer = feasible(rows, [true, false]);
assert.deepEqual(answer, ["none", ["1", "1"]]);

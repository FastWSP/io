import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { feasible, verifyFeasible } = ground.lp;

// 0 < x < 1: the point half way, which keeps a half from both rows.
const rows = [[[1], 1], [[-1], 0]];
const half = "1/2";
const answer = feasible(rows, [true, true]);
assert.deepEqual(answer, ["point", [half], half]);
assert.deepEqual(verifyFeasible(rows, [true, true], answer), []);

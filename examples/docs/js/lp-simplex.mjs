import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

// max x + y subject to x ≤ 1 and y ≤ 2.
const rows = [[[1, 0], 1], [[0, 1], 2]];
const [kind, value, x] = ground.lp.maximize(rows, [1, 1]);
assert.equal(kind, "optimal", "the program is feasible and bounded");
assert.deepEqual([value, x], ["3", ["1", "2"]]);

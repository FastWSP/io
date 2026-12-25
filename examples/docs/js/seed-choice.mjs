import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { choose } = ground.seed;

const gaps = ["0", "-1", "-1/2"];
const c = choose(gaps, "exp", 7, "choice", 0, 64);
assert.deepEqual([c.index, c.draws, c.refused], [0, 1, 0]);
const weights = ["1", "2", "3"];
assert.throws(() => choose(weights, "plain", 7, "choice", 0, 0), { name: "BudgetSpent" });
c.free();

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Assignment, cheapest, verifyCheapest } = ground.assign;

const costs = [1, 2, 2, 3];
const answer = cheapest(2, costs);
assert.deepEqual(verifyCheapest(2, costs, answer), []);
const wrong = new Assignment([0, 1], 4, [0, 0], [1, 3], [0, 1], undefined);
assert.ok(verifyCheapest(2, costs, ["found", wrong]).length > 0);
for (const v of [answer[1], wrong]) v.free();

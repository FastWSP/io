import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { Context, implications } = make.concept;

// Each object has one attribute: any two of them give the third.
const c = new Context(3, [[0], [1], [2]]);
const base = implications(c, 8); // 5 closed sets and 3 pseudo-closed: t = 8
assert.equal(base.length, 3);
assert.deepEqual(base.rules[0], [[1, 2], [0]]);
assert.throws(() => implications(c, 7), { name: "BudgetSpent", budget: 7 });
for (const v of [c, base]) v.free();

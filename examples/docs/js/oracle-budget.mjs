import assert from "node:assert/strict";
import { make, measure } from "@fastwsp/fastwsp";
const { fromRule, split } = make.data;
const { Budget, Host } = measure.oracle;

const d7 = fromRule("D7");
// Budget(0): the zero-feedback setting. The first scored call is refused.
const host = new Host(d7, split(d7, 1, 5), new Budget(0));
assert.throws(() => host.aim.evaluate(d7.reference), { name: "BudgetSpent" });

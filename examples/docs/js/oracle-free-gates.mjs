import assert from "node:assert/strict";
import { make, measure } from "@fastwsp/fastwsp";
const { fromRule, split } = make.data;
const { Budget, Host } = measure.oracle;

const d7 = fromRule("D7");
const host = new Host(d7, split(d7, 1, 5), new Budget(1));
const aim = host.aim;
// A candidate that fails a gate is told which, and costs no call.
assert.deepEqual(aim.evaluate("not a network"), [null, ["shape"]]);
assert.equal(aim.calls, 0);
// A scored call: the reference gets every point of the aim part right.
assert.deepEqual(aim.evaluate(d7.reference), ["1", []]);
assert.equal(aim.remaining, 0);
assert.throws(() => aim.evaluate(d7.reference), { name: "BudgetSpent" });

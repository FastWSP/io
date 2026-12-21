import assert from "node:assert/strict";
import { law, make, measure, search } from "@fastwsp/fastwsp";
const { editSize } = law.count;
const { fromRule, split } = make.data;
const { plant } = make.fault;
const { Budget, Host } = measure.oracle;
const { placebo } = search.arm;

const d7 = fromRule("D7");
const host = new Host(d7, split(d7, 1, 5), new Budget(5));
const start = plant(d7.reference, "hot_unit", { unit: 1 });
const run = placebo(host, start, 3, 1);
// One random edit of 3 weights, left in place whatever it scores, for no call.
assert.ok(editSize(run.start, run.final) <= 3);
assert.equal(run.calls, 0);

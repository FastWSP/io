import assert from "node:assert/strict";
import { ground, make, measure, search } from "@fastwsp/fastwsp";
const { decide } = ground.net;
const { fromRule, split } = make.data;
const { Budget, Host } = measure.oracle;
const { majority } = search.arm;

const d7 = fromRule("D7");
const host = new Host(d7, split(d7, 1, 5), new Budget(5));
const run = majority(host, d7.reference);
// One class everywhere, for no call.
const cls = decide(run.final, [0, 0]);
assert.equal(decide(run.final, [9, 4]), cls);
assert.equal(run.calls, 0);

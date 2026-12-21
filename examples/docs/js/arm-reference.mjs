import assert from "node:assert/strict";
import { make, measure, search } from "@fastwsp/fastwsp";
const { fromRule, split } = make.data;
const { plant } = make.fault;
const { Budget, Host } = measure.oracle;
const { gains } = measure.stat;
const { reference } = search.arm;

const d7 = fromRule("D7");
const host = new Host(d7, split(d7, 1, 5), new Budget(5));
const start = plant(d7.reference, "hot_unit", { unit: 1 });
const run = reference(host, start, d7.reference);
// The healthy network itself: the ceiling of a repair.
assert.ok(run.final.equals(d7.reference));
assert.equal(gains([run]).recovery, "1");

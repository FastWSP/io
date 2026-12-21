import assert from "node:assert/strict";
import { make, measure, search } from "@fastwsp/fastwsp";
const { fromRule, split } = make.data;
const { Budget, Host } = measure.oracle;
const { trained } = search.arm;

const d7 = fromRule("D7");
const host = new Host(d7, split(d7, 1, 5), new Budget(5));
// The start's architecture fitted on 20 labelled points: 10 steps at rate 1/10.
const run = trained(host, d7.reference, 20, 10, "1/10", 1);
assert.deepEqual(run.final.widths, d7.reference.widths);
assert.equal(run.calls, 0); // it pays in labels, not calls

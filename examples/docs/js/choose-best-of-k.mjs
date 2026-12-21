import assert from "node:assert/strict";
import { make, measure, search } from "@fastwsp/fastwsp";
const { fromRule, split } = make.data;
const { plant } = make.fault;
const { Budget, Host } = measure.oracle;
const { pick } = search.choose;

const d7 = fromRule("D7");
const host = new Host(d7, split(d7, 1, 5), new Budget(0));
const faulty = plant(d7.reference, "hot_unit", { unit: 1 });
const candidates = [String(faulty), "not a network", String(d7.reference)];
// Chosen on the select part, which the programmer never sees; no call is spent.
assert.equal(pick(host, candidates), 2);
assert.throws(() => pick(host, []));

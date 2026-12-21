import assert from "node:assert/strict";
import { ground, make, measure, search } from "@fastwsp/fastwsp";
const { Rational } = ground.num;
const { fromRule, split } = make.data;
const { plant } = make.fault;
const { Budget, Host } = measure.oracle;
const { randomSearch } = search.arm;

const d7 = fromRule("D7");
const host = new Host(d7, split(d7, 1, 5), new Budget(5));
const start = plant(d7.reference, "hot_unit", { unit: 1 });
const run = randomSearch(host, start, 2, 1);
assert.ok(run.calls <= 5);
assert.ok(run.seen, "the start is scored");
const [first, best] = run.seen.map(Rational.parse);
assert.ok(best.compare(first) >= 0); // an edit replaces the best only when it scores higher

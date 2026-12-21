import assert from "node:assert/strict";
import { host, make, measure } from "@fastwsp/fastwsp";
const { Session } = host.socket;
const { Task } = host.task;
const { fromRule, split } = make.data;
const { plant } = make.fault;
const { Budget } = measure.oracle;

const d7 = fromRule("D7");
const faulty = plant(d7.reference, "hot_unit", { unit: 1 });
const parts = split(d7, 1, 5);
const session = new Session("budgeted", Task.repair(d7, faulty, 5, parts), d7, parts, new Budget(5));
assert.equal(session.remaining, 5);
// A host with no calls left is the zero-feedback setting, not this one.
assert.throws(() => new Session("budgeted", Task.repair(d7, faulty, 0, parts), d7, parts, new Budget(0)));

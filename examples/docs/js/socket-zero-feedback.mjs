import assert from "node:assert/strict";
import { ground, host, make, measure } from "@fastwsp/fastwsp";
const { diff } = ground.edit;
const { Session } = host.socket;
const { Task } = host.task;
const { fromRule, split } = make.data;
const { plant } = make.fault;
const { Budget } = measure.oracle;

const d7 = fromRule("D7");
const faulty = plant(d7.reference, "hot_unit", { unit: 1 });
const parts = split(d7, 1, 5);
const task = Task.repair(d7, faulty, 0, parts);
const session = new Session("once", task, d7, parts, new Budget(0));
// No look at a score: every offer is BudgetSpent, and costs nothing.
const ticket = session.offer(d7.reference);
assert.throws(() => session.score(ticket), { name: "BudgetSpent" });
const outcome = session.submit(String(diff(faulty, d7.reference)));
const [, , full] = outcome.verdict;
assert.ok(full);

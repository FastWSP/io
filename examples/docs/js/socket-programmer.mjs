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
const task = Task.repair(d7, faulty, 2, parts);
const session = new Session("budgeted", task, d7, parts, new Budget(2));
// The caller shows the view, offers candidates, scores them when it likes, and submits.
assert.ok(new TextDecoder().decode(session.view).startsWith("task 6\nrepair\n"));
const ticket = session.offer(faulty);
assert.notEqual(session.score(ticket)[0], "1");
const outcome = session.submit(String(diff(faulty, d7.reference)));
const [, , full] = outcome.verdict;
assert.ok(full);
assert.equal(outcome.calls, 1);

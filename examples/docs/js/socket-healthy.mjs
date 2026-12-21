import assert from "node:assert/strict";
import { host, make, measure } from "@fastwsp/fastwsp";
const { Session } = host.socket;
const { Task } = host.task;
const { fromRule, split } = make.data;
const { Budget } = measure.oracle;

const d7 = fromRule("D7");
const task = Task.healthy(d7, d7.reference, 0);
// The empty edit is a permitted answer: the network is already right.
const outcome = new Session("healthy", task, d7, split(d7, 1, 5), new Budget(0)).submit("");
assert.deepEqual(outcome.verdict, [true, "0"]); // unchanged, no damage

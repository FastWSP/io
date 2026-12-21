import assert from "node:assert/strict";
import { host, make } from "@fastwsp/fastwsp";
const { Task } = host.task;
const { fromRule } = make.data;

const d7 = fromRule("D7");
// P4: read the reference network as a rule. The view holds its weights only.
const task = Task.read(d7, d7.reference);
assert.deepEqual(task.view()[0], ["task", "read"]);
const reading = "if x0 - x1 >= 1: 2\nelif x0 - x1 < 0: 1\nelse: 0";
assert.deepEqual(task.score(reading), ["1", 2]); // read: agreement 1, size 2
// An answer that cannot be scored is a result, not an error.
assert.deepEqual(task.score("x0 or x1"), ["refused", ["does not read"]]);

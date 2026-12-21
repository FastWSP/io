import assert from "node:assert/strict";
import { host, make } from "@fastwsp/fastwsp";
const { Reader } = host.socket;
const { Task } = host.task;
const { fromRule } = make.data;

const d7 = fromRule("D7");
const reader = new Reader(Task.read(d7, d7.reference), 1, 2);
const rule = "if x0 - x1 >= 1: 2\nelif x0 - x1 < 0: 1\nelse: 0";
// The answers for the network, its relabelled twin, its symmetric copy and random weights.
const twin = "if x0 - x1 >= 1: 0\nelif x0 - x1 < 0: 2\nelse: 1";
const readings = reader.submit({ network: rule, twin, copy: rule, random: null });
assert.deepEqual(readings.network.verdict, ["1", 2]); // read: agreement 1, size 2
assert.ok(readings.same);
// "No rule" is right on the random network exactly when none exists within the cap.
assert.equal(readings.randomRight, !readings.exists);

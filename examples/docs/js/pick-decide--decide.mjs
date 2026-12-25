import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rule, decide, verifyDecision } = ground.pick;

const plain = new Rule(0);
// Two options share the best score: they tie, and neither is picked.
const two = decide([3, 5, 5, 1], plain);
assert.deepEqual([two.verdict, two.tied, two.choice], ["tied", [1, 2], undefined]);
assert.equal(two.gap, "2");
// One option leads: it is chosen.
const one = decide(["1/2", "1/3"], plain);
assert.deepEqual([one.choice, one.gap], [0, "1/6"]);
// The best must be more than 0: nothing.
const floor = new Rule(0, 0);
const none = decide([0, 0], floor);
assert.deepEqual([none.verdict, none.best], ["nothing", "0"]);
assert.deepEqual(verifyDecision([0, 0], none), []);
for (const value of [two, one, none, plain, floor]) value.free();

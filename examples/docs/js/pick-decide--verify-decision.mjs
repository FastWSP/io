import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Decision, Rule, decide, verifyDecision } = ground.pick;

const scores = [3, 5, 5, 1];
const rule = new Rule(0);
const made = decide(scores, rule);
assert.deepEqual(verifyDecision(scores, made), []);
// A decision that leaves a tied option out is found.
const forged = new Decision(rule, 4, 5, [1], 2);
assert.ok(verifyDecision(scores, forged).length > 0);
for (const value of [made, forged, rule]) value.free();

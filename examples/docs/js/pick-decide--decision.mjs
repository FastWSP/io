import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Decision, Rule, decide } = ground.pick;

const rule = new Rule(1);
const d = decide([10, 9, 7], rule);
assert.deepEqual([d.options, d.best, d.tied, d.gap], [3, "10", [0, 1], "3"]);
assert.deepEqual([d.verdict, d.choice, d.rule.text()], ["tied", undefined, rule.text()]);
// A decision has no equals here: by its one text, the same digest is the same decision.
const built = new Decision(rule, 3, 10, [0, 1], 3);
assert.equal(d.digest(), built.digest());
assert.ok(d.text().endsWith("options 3\nbest 10\nverdict tied\ntied 0 1\ngap 3\n"));
for (const value of [d, built, rule]) value.free();

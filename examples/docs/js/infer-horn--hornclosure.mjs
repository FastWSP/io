import assert from "node:assert/strict";
import { know } from "@fastwsp/fastwsp";
const { HornRules, hornClosure } = know.infer;

const rules = new HornRules(4, [[[], 0], [[0], 1], [[1], 2]]);
const closure = hornClosure(rules);
assert.deepEqual(closure.derived(), [0, 1, 2]);
assert.equal(closure.stage(2), 3);
assert.ok(!closure.follows(3));
for (const value of [rules, closure]) value.free();

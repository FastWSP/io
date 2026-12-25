import assert from "node:assert/strict";
import { know } from "@fastwsp/fastwsp";
const { HornRules, hornCheck, hornClosure } = know.infer;

const rules = new HornRules(5, [
  [[], 0], [[], 1], [[0, 1], 2], [[0], 3], [[3], 2], [[0], 4], [[1], 4],
]);
const closure = hornClosure(rules);
assert.deepEqual(closure.derived(), [0, 1, 2, 3, 4]);
assert.equal(closure.reason(4), 5);
hornCheck(rules, closure);
for (const value of [rules, closure]) value.free();

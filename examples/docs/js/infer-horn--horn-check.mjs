import assert from "node:assert/strict";
import { know } from "@fastwsp/fastwsp";
const { HornRules, hornCheck, hornClosure } = know.infer;

const rules = new HornRules(2, [[[], 0], [[0], 1]]);
const other = new HornRules(2, [[[], 0]]);
const [right, wrong] = [hornClosure(rules), hornClosure(other)];
hornCheck(rules, right);
assert.throws(() => hornCheck(rules, wrong));
for (const value of [rules, other, right, wrong]) value.free();

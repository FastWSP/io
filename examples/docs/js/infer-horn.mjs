import assert from "node:assert/strict";
import { know } from "@fastwsp/fastwsp";
const { HornRules } = know.infer;

const rules = new HornRules(4, [[[1], 2], [[], 0], [[0], 1]]);
assert.equal(rules.len(), 3);
assert.deepEqual(rules.rule(2), [[1], 2]);
rules.free();

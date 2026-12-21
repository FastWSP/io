import assert from "node:assert/strict";
import { know } from "@fastwsp/fastwsp";
const { RuleList } = know.read;

const rules = new RuleList("if x0 >= 5: 1\nelif x0 + x1 > 6: 2\nelse: 0", 2, 3);
assert.equal(rules.decide([7, 9]), 1);
assert.equal(rules.decide([3, 4]), 2);
assert.equal(rules.size, 2);
// `>` is read in place as `>=`.
assert.ok(rules.equals(new RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3)));
assert.throws(() => new RuleList("if x0 * x1 >= 5: 1\nelse: 0", 2, 3));

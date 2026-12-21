import assert from "node:assert/strict";
import { know, law, make } from "@fastwsp/fastwsp";
const { byPosition, RuleList } = know.read;
const { permute } = law.sym;
const { compileRules } = make.build;

const rules = new RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3);
const domain = [0, 1].map(() => Array.from({ length: 10 }, (_, i) => i));
const net = compileRules(rules.rules, 0, 3, domain, "weighted");
assert.ok(byPosition(net).equals(rules));
// It trusts every position: the same function with its hidden units moved is not read.
assert.equal(byPosition(permute(net, "L1", [1, 0, 2, 3])), null);

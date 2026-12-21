import assert from "node:assert/strict";
import { know, law, make } from "@fastwsp/fastwsp";
const { byStructure, RuleList } = know.read;
const { permute, rescale } = law.sym;
const { compileRules } = make.build;

const rules = new RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3);
const domain = [0, 1].map(() => Array.from({ length: 10 }, (_, i) => i));
const net = compileRules(rules.rules, 0, 3, domain, "weighted");
// Moved and rescaled hidden units read the same.
const moved = rescale(permute(net, "L1", [3, 2, 1, 0]), "L1", 0, 7);
assert.ok(byStructure(moved).equals(rules));

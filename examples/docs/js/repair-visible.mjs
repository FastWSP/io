import assert from "node:assert/strict";
import { know, make, search } from "@fastwsp/fastwsp";
const { grade, RuleList } = know.read;
const { compileRules } = make.build;
const { plant } = make.fault;
const { visible } = search.repair;

const spec = new RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3);
const domain = [0, 1].map(() => Array.from({ length: 10 }, (_, i) => i));
const healthy = compileRules(spec.rules, 0, 3, domain, "weighted");
const hot = plant(healthy, "hot_unit", { unit: 1 });
assert.notEqual(grade(spec, hot, domain)[0], "1");
const [repaired, change] = visible(hot, spec, domain);
assert.ok(repaired, "a repair");
assert.equal(grade(spec, repaired, domain)[0], "1");
assert.equal(change[0], "program");

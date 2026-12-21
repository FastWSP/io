import assert from "node:assert/strict";
import { know, make, search } from "@fastwsp/fastwsp";
const { RuleList } = know.read;
const { compileRules } = make.build;
const { isInvisible, plant } = make.fault;
const { invisible } = search.repair;

const spec = new RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3);
const domain = [0, 1].map(() => Array.from({ length: 10 }, (_, i) => i));
const healthy = compileRules(spec.rules, 0, 3, domain, "weighted");
const swapped = plant(healthy, "swapped_outputs", { rows: [0, 2] });
assert.ok(isInvisible(swapped, healthy));
const [repaired, change] = invisible(swapped, spec, domain);
assert.ok(repaired, "a repair");
assert.ok(repaired.equals(healthy));
assert.deepEqual(change, ["outputs", [2, 1, 0]]);

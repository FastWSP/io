import assert from "node:assert/strict";
import { know, make, search } from "@fastwsp/fastwsp";
const { RuleList } = know.read;
const { compileRules } = make.build;
const { plant } = make.fault;
const { fromReading, invisible } = search.repair;

const spec = new RuleList("if x0 >= 5: 1\nelif x0 + x1 >= 7: 2\nelse: 0", 2, 3);
const domain = [0, 1].map(() => Array.from({ length: 10 }, (_, i) => i));
const healthy = compileRules(spec.rules, 0, 3, domain, "weighted");
// A cycle of three outputs: no one transposition undoes it.
const cycled = plant(plant(healthy, "swapped_outputs", { rows: [0, 1] }),
                     "swapped_outputs", { rows: [1, 2] });
assert.equal(invisible(cycled, spec, domain)[0], null);
const [repaired] = fromReading(cycled, spec, domain);
assert.ok(repaired, "a repair");
assert.ok(repaired.equals(healthy));

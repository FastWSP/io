import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { SuccessRule } = measure.stat;

const rule = new SuccessRule("P2", { budget: 20 });
const text = "rule P2\nrepeats 3\nbudget 20\nfloor 1/2\nover-placebo 1/4\nover-search 2\n";
assert.equal(rule.text, text);
// JavaScript reads no rule back from its text: written out with every default, it is the same rule.
const full = new SuccessRule("P2", { budget: 20, repeats: 3, floor: "1/2", "over-placebo": "1/4", "over-search": 2 });
assert.ok(full.text === text && full.digest() === rule.digest());
// P2 has no default budget: it must be given.
assert.throws(() => new SuccessRule("P2", {}));

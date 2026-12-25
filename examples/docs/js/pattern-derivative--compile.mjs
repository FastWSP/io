import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Automaton, Pattern } = ground.pattern;

const [a, b] = [Pattern.symbols([[97, 97]]), Pattern.symbols([[98, 98]])];
const p = Pattern.seq([a, b]).star();
assert.equal(Automaton.compile(p, 3).states, 3);
assert.throws(() => Automaton.compile(p, 2), { name: "BudgetSpent", budget: 2 });
for (const value of [a, b, p]) value.free();

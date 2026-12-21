import assert from "node:assert/strict";
import { host, make, measure } from "@fastwsp/fastwsp";
const { Session } = host.socket;
const { Task } = host.task;
const { Recipe } = make.build;
const { fromRule, split } = make.data;
const { Budget } = measure.oracle;

const d7 = fromRule("D7");
const task = Task.write(d7, [d7.features, d7.classes], "arch 2-4-2-3 relu relu linear", 100, 0);
const start = () => new Session("recipe", task, d7, split(d7, 1, 5), new Budget(0));
// The answer is a program the host reads as data and realizes, never runs.
const text = String.raw`compile_rules("if x0 - x1 >= 1: 2\nelif x0 - x1 < 0: 1\nelse: 0", 3, [[0, 9], [0, 9]])`;
const recipe = new Recipe(text);
const outcome = start().submit(recipe);
const [right, , within] = outcome.verdict;
assert.ok(right === "1" && within);
// Any other answer is refused in the verdict.
const other = start().submit("arch 2-3 linear");
assert.deepEqual(other.verdict, ["refused", ["not a recipe"]]);

import { law, make } from "@fastwsp/fastwsp";

// D5: 3 inputs, 3 distinct comparisons, 3 rules, 3 actions
const d5 = make.data.fromRule("D5");
console.log("weighted", law.count.compiledSize(3, 3, 3, 3), "compiled", law.count.params(d5.reference.widths));
// a table carries no rules in JavaScript yet: D5's three, as Python's d5.rules gives them
const rules = [
  [[[[1, 0, 0], "<", 2]], 1],
  [[[[0, 1, 0], ">=", 1], [[1, 0, -1], ">=", 1]], 2],
  [[[[0, 1, 0], ">=", 1]], 1],
];
const layered = make.build.compileRules(rules, d5.default, 3, d5.domain, "layered");
console.log("layered", law.count.compiledSize(3, 3, 3, 3, "layered"), "compiled", law.count.params(layered.widths));

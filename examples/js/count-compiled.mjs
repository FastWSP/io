import { law, make } from "@fastwsp/fastwsp";

// D5: 3 inputs, 3 distinct comparisons, 3 rules, 3 actions
const d5 = make.data.fromRule("D5");
console.log("weighted", law.count.compiledSize(3, 3, 3, 3), "compiled", law.count.params(d5.reference.widths));
const layered = make.build.compileRules(d5.rules, d5.default, 3, d5.domain, "layered");
console.log("layered", law.count.compiledSize(3, 3, 3, 3, "layered"), "compiled", law.count.params(layered.widths));

import { law, make } from "@fastwsp/fastwsp";
const { compiledSize, params } = law.count;

// D5: 3 inputs, 3 distinct comparisons, 3 rules, 3 actions
const d5 = make.data.fromRule("D5");
console.log("weighted", compiledSize(3, 3, 3, 3), "compiled", params(d5.reference.widths));
const layered = make.build.compileRules(d5.rules, d5.default, 3, d5.domain, "layered");
const size = compiledSize(3, 3, 3, 3, "layered");
console.log("layered", size, "compiled", params(layered.widths));

import { law, make } from "@fastwsp/fastwsp";

// D5: 3 inputs, 3 distinct comparisons, 3 rules, 3 actions
const d5 = make.data.fromRule("D5");
console.log("weighted", law.count.compiledSize(3, 3, 3, 3), "compiled", law.count.params(d5.reference.widths));
// make.build.compileRules is not in the npm package: the layered count, without the network to check it against
console.log("layered", law.count.compiledSize(3, 3, 3, 3, "layered"));

import { measure } from "@fastwsp/fastwsp";
const { SuccessRule, Evidence, judge } = measure.stat;

const rule = new SuccessRule("P1", { "size-limit": 57 });
const recorded = rule.digest();
console.log(rule.text.replace(/\n$/, ""));
console.log("recorded", recorded);
for (const [label, evidence] of [["right everywhere, 57 weights", Evidence.write(1, 57)],
                                 ["63/64 right, 60 weights", Evidence.write("63/64", 60)]]) {
  const [tag, unmet] = judge(rule, evidence, recorded);
  console.log(`${label}: ${tag}` + unmet.map(([, reason]) => `; ${reason}`).join(""));
}
try {
  judge(new SuccessRule("P1", { "size-limit": 60 }), Evidence.write(1, 60), recorded);
} catch (e) {
  console.log("the limit moved after the run:", e.name, e.message);
}

import { make, measure } from "@fastwsp/fastwsp";
const { Host, Budget } = measure.oracle;

const t = make.data.fromRule("D5");
const hot = make.fault.plant(t.reference, "hot_unit", { unit: 3 });
const host = new Host(t, make.data.split(t, 20261204), new Budget(5));
const [score] = host.aim.evaluate(hot);
console.log("aim part, hot unit:", score);
console.log("keeps the reference over the hot unit:", host.keeps(t.reference, hot) ? "yes" : "no");
console.log("keeps the hot unit over the reference:", host.keeps(hot, t.reference) ? "yes" : "no");
console.log("report part, hot unit:", host.report(hot));
try {
  host.report(t.reference);
} catch (e) {
  console.log("report again:", e.name, e.message);
}
console.log("calls spent:", host.calls);

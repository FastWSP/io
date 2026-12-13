import { law, make } from "@fastwsp/fastwsp";

const d5 = make.data.fromRule("D5");
const s = make.data.split(d5, 20261204);
const [places, reached] = law.table.support(d5.reference, d5.domain, [s.aim, s.select, s.report]);
console.log("situations:", places.length, "| the aim part reaches", reached);
for (const [i, part] of ["aim", "select", "report"].entries()) {
  const points = places.reduce((n, [, , counts]) => n + counts[i], 0);
  const on = places.filter(([, , counts]) => counts[i] > 0).length;
  console.log(`  ${part}: ${points} points on ${on} situations`);
}
console.log("answered from no data:", places.filter(([, , counts]) => counts[0] === 0).length, "situations");

// as a fold the caller holds: each part's points pass through, and only where they lie stays
const fold = new law.table.SupportFold(d5.reference, d5.domain, 3);
for (const [i, part] of [s.aim, s.select, s.report].entries()) fold.addAll(part, i);
const same = JSON.stringify(fold.result()) === JSON.stringify([places, reached]) ? "yes" : "no";
console.log(`as a fold, over ${fold.seen} points, the same:`, same);

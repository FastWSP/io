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

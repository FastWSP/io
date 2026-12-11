import { ground, make } from "@fastwsp/fastwsp";

const d5 = make.data.fromRule("D5");
const d1 = make.data.fromRule("D1", 20261204);
for (const t of [d5, d1]) {
  const right = t.points.filter(([x, y]) => ground.net.decide(t.reference, x) === y).length;
  console.log(`${t.name}: ${t.features.join(", ")} -> ${t.classes.join(", ")}`);
  console.log(`  reference right on ${right} of ${t.points.length}`);
}
console.log("D1 with seed 20261204 says yes from x =", d1.points.find(([x, y]) => y === 1)[0][0]);

import { ground, make } from "@fastwsp/fastwsp";
const { decide } = ground.net;

const d7 = make.data.fromRule("D7");
for (const [t, x] of [[d7, [5, 2]], [make.data.relabelTwin(d7), [5, 2]], [make.data.featureTwin(d7, 0, 1), [2, 5]]]) {
  const right = t.points.filter(([p, y]) => decide(t.reference, p) === y).length;
  console.log(`${t.name}: ${t.features.join(", ")} -> ${t.classes.join(", ")}`);
  console.log(`  reference right on ${right} of ${t.points.length}`);
  console.log(`  ${t.features[0]} ${x[0]}, ${t.features[1]} ${x[1]}: ${t.classes[decide(t.reference, x)]}`);
}

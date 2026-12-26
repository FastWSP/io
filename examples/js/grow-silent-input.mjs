import { ground, make } from "@fastwsp/fastwsp";
const { decide } = ground.net;

const d5 = make.data.fromRule("D5");
const grown = make.grow.addSilentInput(d5.reference);
console.log("widths", d5.reference.widths.join("-"), "->", grown.widths.join("-"));
console.log("weights:", d5.reference.weights().length, "->", grown.weights().length);
for (const extra of [0, 5, -3]) {
  const kept = ([x]) => decide(grown, [...x, extra]) === decide(d5.reference, x);
  const same = d5.points.filter(kept).length;
  console.log(`the new input at ${extra}: ${same} of ${d5.points.length} decisions the same`);
}

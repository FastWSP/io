import { ground, know, make } from "@fastwsp/fastwsp";

const d5 = make.data.fromRule("D5");
const grown = make.grow.addSilentInput(d5.reference);
const back = know.shrink.dropUnheardInput(grown, 3);
console.log("widths", ...[d5.reference, grown, back].map((n) => n.widths.join("-")));
const same = ground.text.render(back) === ground.text.render(d5.reference);
console.log("the network it grew from, weight for weight:", same);

try {
  know.shrink.dropUnheardInput(d5.reference, 0);
} catch (e) {
  console.log(e.name, e.message);
}

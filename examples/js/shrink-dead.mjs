import { ground, know, law, make } from "@fastwsp/fastwsp";

const t = make.data.fromRule("D5");
const lowFuel = know.shrink.dropDead(t.reference, [[0, 1], [0, 7], [0, 7]]);
const widths = (n) => `[${n.widths.join(", ")}]`;
console.log("widths", widths(t.reference), "->", widths(lowFuel));
console.log(ground.text.render(lowFuel));
const range = (n) => [...Array(n).keys()];
const domains = [["fuel 0..1", [range(2), range(8), range(8)]], ["fuel 0..7", t.domain]];
for (const [label, domain] of domains) {
  const same = law.table.sameFunction(t.reference, lowFuel, domain);
  console.log(`${label}:`, same ? "same outputs" : "other outputs");
}

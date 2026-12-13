import { ground, know, law, make } from "@fastwsp/fastwsp";

const t = make.data.fromRule("D5");
const lowFuel = know.shrink.dropDead(t.reference, [[0, 1], [0, 7], [0, 7]]);
console.log("widths", `[${t.reference.widths.join(", ")}]`, "->", `[${lowFuel.widths.join(", ")}]`);
console.log(ground.text.render(lowFuel));
const range = (n) => [...Array(n).keys()];
for (const [label, domain] of [["fuel 0..1", [range(2), range(8), range(8)]], ["fuel 0..7", t.domain]]) {
  const same = law.table.sameFunction(t.reference, lowFuel, domain);
  console.log(`${label}:`, same ? "same outputs" : "other outputs");
}

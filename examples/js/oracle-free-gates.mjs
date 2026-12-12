import { ground, make, measure } from "@fastwsp/fastwsp";
const { Host, Budget } = measure.oracle;

const t = make.data.fromRule("D5");
const host = new Host(t, make.data.split(t, 20261204), new Budget(1));
// one unit more in L2, which nothing listens to, written as text
const bigger = ground.text.render(t.reference, "sparse").replace("arch 3-6-3-3", "arch 3-6-4-3")
  + "\nL2.W[3, :] = [1, -2, 3, 0, -1, 2]\nL2.b[3] = -3";
for (const [label, candidate] of [["not a network", "not a network"],
                                  ["a weight of 10^7", ground.edit.apply(t.reference, "L1.W[0, 0] = 10000000")],
                                  ["one unit more", bigger],
                                  ["the reference", t.reference],
                                  ["one unit more, budget spent", bigger]]) {
  const [score, failed] = host.aim.evaluate(candidate);
  const result = failed.length ? `fails ${failed.join(", ")}` : `score ${score}`;
  console.log(`${label}: ${result}, calls ${host.calls}`);
}

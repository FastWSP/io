import { ground, know, make } from "@fastwsp/fastwsp";

const t = make.data.fromRule("D5");
const x = [7, 7, 4];
console.log("fuel 7, load 7, dist 4:", t.classes[ground.net.decide(t.reference, x)]);
for (const delta of ["1/1000", "1/500"]) {
  const safe = know.bound.decisionSafe(t.reference, x, delta);
  console.log(`every weight moved by up to ${delta}:`, safe ? "safe" : "not proven safe");
}

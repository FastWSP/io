import { know, make } from "@fastwsp/fastwsp";

const t = make.data.fromRule("D5");
const cube = [[0, 7], [0, 7], [0, 7]];
const iv = know.bound.interval(t.reference, cube), lin = know.bound.linear(t.reference, cube);
for (const [i, name] of t.classes.entries()) {
  console.log(`${name}: interval [${iv[i][0]}, ${iv[i][1]}], linear [${lin[i][0]}, ${lin[i][1]}]`);
}

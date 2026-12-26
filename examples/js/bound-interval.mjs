import { know, make } from "@fastwsp/fastwsp";

const t = make.data.fromRule("D5");
const cube = [[0, 7], [0, 7], [0, 7]];
for (const [i, [lo, hi]] of know.bound.interval(t.reference, cube).entries()) {
  console.log(`${t.classes[i]} in [${lo}, ${hi}]`);
}

const point = [[1, 1], [7, 7], [0, 0]];
const ranges = know.bound.interval(t.reference, point).map(([lo, hi]) => `[${lo}, ${hi}]`);
console.log("fuel 1, load 7, dist 0:", ...ranges);

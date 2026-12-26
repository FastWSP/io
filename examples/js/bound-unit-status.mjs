import { know, make } from "@fastwsp/fastwsp";

const t = make.data.fromRule("D5");
const cubes = [
  ["fuel 0..7", [[0, 7], [0, 7], [0, 7]]],
  ["fuel 0..1", [[0, 1], [0, 7], [0, 7]]],
];
for (const [label, cube] of cubes) {
  console.log(label + ", load 0..7, dist 0..7");
  const status = know.bound.unitStatus(t.reference, cube);
  for (const [i, name] of t.reference.names.entries()) {
    const said = status[i] && status[i].length ? status[i].join(" ") : "not relu";
    console.log(`  ${name}:`, said);
  }
}

import { make } from "@fastwsp/fastwsp";

const d5 = make.data.fromRule("D5");
let s = make.data.split(d5, 20261204);
console.log("D5 split:", s.split);
for (const [part, points] of [["aim", s.aim], ["select", s.select], ["report", s.report]]) {
  const counts = d5.classes.map((c, i) => `${c} ${points.filter(([, y]) => y === i).length}`);
  console.log(`  ${part} ${points.length}: ${counts.join(", ")}`);
}

s = make.data.split(make.data.fromRule("D3"), 20261204);
const [aim, select, report] = [s.aim.length, s.select.length, s.report.length];
console.log("D3 split:", s.split, `(aim ${aim}, select ${select}, report ${report})`);

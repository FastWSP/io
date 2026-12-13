import { ground, make, measure } from "@fastwsp/fastwsp";
const { SelectiveFold, SelectivePairedFold, selective, selectivePaired } = measure.stat;

const d5 = make.data.fromRule("D5");
const moved = make.fault.plant(d5.reference, "output_bias", { row: 0 });
const key = d5.points.map(([, y]) => y);
const answers = {};
for (const [name, net, margin] of [["the truck", d5.reference, 0], ["one bias moved", moved, 0], ["one bias moved", moved, 2]]) {
  answers[`${name} ${margin}`] = d5.points.map(([x]) => ground.net.decideOrAbstain(net, x, margin));
  const s = selective(answers[`${name} ${margin}`], key);
  console.log(`${name}, margin ${margin}: right ${s.right}, wrong ${s.wrong}, asked ${s.asked}; coverage ${s.coverage}, risk ${s.risk}`);
}
const [wins, losses] = selectivePaired(answers["one bias moved 2"], answers["one bias moved 0"], key);
console.log(`one bias moved, margin 2 against margin 0: ${wins} won, ${losses} lost`);

// as folds the caller holds: the items pass through one at a time, and only the counts stay
const [fold, paired] = [new SelectiveFold(), new SelectivePairedFold()];
for (const [i, y] of key.entries()) {
  fold.add(answers["one bias moved 2"][i], y);
  paired.add(answers["one bias moved 2"][i], answers["one bias moved 0"][i], y);
}
const [f, [won, lost]] = [fold.result(), paired.result()];
const margin2 = `as folds, margin 2: coverage ${f.coverage}, risk ${f.risk};`;
console.log(margin2, `against margin 0: ${won} won, ${lost} lost`);

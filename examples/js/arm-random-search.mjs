import { ground, make, measure, search } from "@fastwsp/fastwsp";
const { Host, Budget } = measure.oracle;

const t = make.data.fromRule("D5");
const hot = make.fault.plant(t.reference, "hot_unit", { unit: 3 });
const host = new Host(t, make.data.split(t, 20261204), new Budget(25));

const run = search.arm.randomSearch(host, hot, 2, 0);
const [first, best] = run.seen;
console.log(`aim part: first ${first}, best ${best}`);
console.log(String(ground.edit.diff(hot, run.final)));
console.log(
  `report part: start ${run.heldOut[0]}, final ${run.reported}, reference ${run.ceiling}`,
);
console.log(`calls ${run.calls}, recovery ${measure.stat.gains(run).recovery}`);

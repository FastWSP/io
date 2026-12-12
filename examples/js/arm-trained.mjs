import { make, measure, search } from "@fastwsp/fastwsp";
const { Host, Budget } = measure.oracle;

const t = make.data.fromRule("D5");
const hot = make.fault.plant(t.reference, "hot_unit", { unit: 3 });
const parts = make.data.split(t, 20261204);

for (const labels of [8, 32, 128, 255]) {
  const run = search.arm.trained(new Host(t, parts, new Budget(0)), hot, labels, 300, "1/10", 0);
  console.log(`${labels} labels: final ${run.reported}, calls ${run.calls}, recovery ${measure.stat.gains(run).recovery}`);
}

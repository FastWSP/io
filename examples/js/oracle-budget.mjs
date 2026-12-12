import { make, measure } from "@fastwsp/fastwsp";
const { Host, Budget } = measure.oracle;

const t = make.data.fromRule("D5");
const hot = make.fault.plant(t.reference, "hot_unit", { unit: 3 });
for (const budget of [new Budget(2), new Budget(0)]) {
  console.log(`budget ${budget.calls}:`);
  const host = new Host(t, make.data.split(t, 20261204), budget);
  const aim = host.aim;
  for (const net of [t.reference, hot, t.reference]) {
    try {
      const [score] = aim.evaluate(net);
      console.log(`  score ${score}, calls ${aim.calls}, remaining ${aim.remaining}`);
    } catch (e) {
      console.log(" ", e.name, e.message);
      break;
    }
  }
}

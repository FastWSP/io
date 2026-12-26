import { make, measure } from "@fastwsp/fastwsp";
const { Host, Budget, Batch } = measure.oracle;

const t = make.data.fromRule("D5");
const parts = make.data.split(t, 20261204);
const hot = make.fault.plant(t.reference, "hot_unit", { unit: 3 });
const batched = new Host(t, parts, new Budget(5), { batch: new Batch(64), seed: 20261204 });
const scores = Array.from({ length: 5 }, () => batched.aim.evaluate(hot)[0]);
console.log("hot unit, 5 batches of 64:", ...scores);
const whole = new Host(t, parts, new Budget(1));
console.log(`hot unit, all ${parts.aim.length} aim points:`, whole.aim.evaluate(hot)[0]);

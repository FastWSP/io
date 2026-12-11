import { make, host } from "@fastwsp/fastwsp";

const t = make.data.fromRule("D5");
const faulty = make.fault.plant(t.reference, "output_bias", { row: 0 });
const task = host.task.Task.repair(t, faulty, 0, make.data.split(t, 20261204));
console.log(task.problem, task.kind);
for (const [name, value] of host.task.view(task)) {
  console.log(`${name}: ${value}`);
}

for (const answer of ["L3.b[0] = 1", "L3.b[0] += 1"]) {
  const [recovery, edit, full] = host.task.score(task, answer);
  console.log(`${answer} -> recovery ${recovery}, edit ${edit}, full ${full}`);
}
const [tag, reasons] = host.task.score(task, "not an edit");
console.log(`not an edit -> ${tag}: ${reasons.join(", ")}`);

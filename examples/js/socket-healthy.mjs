import { make, host, measure } from "@fastwsp/fastwsp";
const { Session } = host.socket;
const { Budget } = measure.oracle;

const t = make.data.fromRule("D5");
const parts = make.data.split(t, 20261204);
const task = host.task.Task.healthy(t, t.reference, 0);
const answers = [["leave it", null], ["nudge", "L1.b[0] += 1"]];

for (const [name, answer] of answers) {
  const out = new Session("healthy", task, t, parts, new Budget(0)).submit(answer);
  const [unchanged, damage] = out.verdict;
  console.log(`${name}: ${out.form} -> unchanged ${unchanged}, damage ${damage}`);
}

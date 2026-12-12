import { make, measure, host } from "@fastwsp/fastwsp";
const { Budget } = measure.oracle;
const { Task } = host.task;
const { Session } = host.socket;

const t = make.data.fromRule("D5");
const parts = make.data.split(t, 20261204);
const faulty = make.fault.plant(t.reference, "output_bias", { row: 0 });
const task = Task.repair(t, faulty, 0, parts);

const programmers = [["one programmer", "L3.b[0] = 1"], ["another", "L3.b[0] = 2"]];
for (const [name, text] of programmers) {
  const session = new Session("once", task, t, parts, new Budget(0));
  console.log(`shown ${session.view.length} bytes in the setting ${session.setting}, ${session.remaining} calls left`);
  const out = session.submit(text);
  const [recovery, , full] = out.verdict;
  console.log(`${name}: ${out.form} -> recovery ${recovery}, full ${full}, calls ${out.calls}, view ${out.view.slice(0, 12)}`);
}

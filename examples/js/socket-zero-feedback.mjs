import { make, host, measure } from "@fastwsp/fastwsp";
const { Session } = host.socket;
const { Budget } = measure.oracle;

const t = make.data.fromRule("D5");
const parts = make.data.split(t, 20261204);
const faulty = make.fault.plant(t.reference, "output_bias", { row: 0 });
const task = host.task.Task.repair(t, faulty, 0, parts);

const session = new Session("once", task, t, parts, new Budget(0));
const ticket = session.offer(faulty);
try {
  session.score(ticket);
} catch (e) {
  console.log(`tried the oracle: ${e.name}, ${e.message}`);
}
const out = session.submit("L3.b[0] = 1");
const [recovery, edit, full] = out.verdict;
console.log(`recovery ${recovery}, edit ${edit}, full ${full}`);
console.log(`calls ${out.calls}`);
try {
  new Session("once", task, t, parts, new Budget(5));
} catch (e) {
  console.log(`${e.name}: ${e.message}`);
}

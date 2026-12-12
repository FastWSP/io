import { make, host } from "@fastwsp/fastwsp";
const { Task } = host.task;
const { Reader } = host.socket;

const t = make.data.fromRule("D5");
const task = Task.read(t, t.reference);

// know.read is not in the npm package yet, so the two programmers here are one that recalls
// the task's rules and one that answers nothing
const recall = (view) => "if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0";
const nothing = (view) => null;

for (const [name, programmer] of [["recall", recall], ["nothing", nothing]]) {
  const r = new Reader(task, 20261204, 4);
  const order = r.order;
  const readings = r.submit(Object.fromEntries(order.map((network) => [network, programmer(r.view(network))])));
  console.log(`${name}, in the order ${order.join(", ")}`);
  const [network, twin] = [readings.network.verdict[0], readings.twin.verdict[0]];
  console.log(`  network ${network}, twin ${twin}, copy same ${readings.same}, random right ${readings.randomRight}`);
}

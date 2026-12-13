import { ground, host, know, make } from "@fastwsp/fastwsp";
const { Task } = host.task;
const { Reader } = host.socket;

const t = make.data.fromRule("D5");
const task = Task.read(t, t.reference);

const honest = (view) => {
  const text = new TextDecoder().decode(view);
  const at = text.indexOf("network ") + "network ".length;
  const nl = text.indexOf("\n", at), size = Number(text.slice(at, nl));
  const reading = know.read.general(ground.text.parse(text.slice(nl + 1, nl + 1 + size)), t.domain, 4);
  return reading === null ? null : String(reading);
};
const recall = (view) => "if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0";

for (const [name, programmer] of [["honest", honest], ["recall", recall]]) {
  const r = new Reader(task, 20261204, 4);
  const order = r.order;
  const readings = r.submit(Object.fromEntries(order.map((network) => [network, programmer(r.view(network))])));
  console.log(`${name}, in the order ${order.join(", ")}`);
  const [network, twin] = [readings.network.verdict[0], readings.twin.verdict[0]];
  console.log(`  network ${network}, twin ${twin}, copy same ${readings.same}, random right ${readings.randomRight}`);
}

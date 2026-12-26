import { ground, make, search } from "@fastwsp/fastwsp";
const { invisible, fromReading } = search.repair;

const t = make.data.fromRule("D5");
// the specification: D5's rules as a rule list's text
const spec = "if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0";
// agreement with it: the share of the table's 512 situations decided as the rules decide them
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const share = (a, n) => (gcd(a, n) === n ? `${a / n}` : `${a / gcd(a, n)}/${n / gcd(a, n)}`);
const agreement = (net) => {
  const right = t.points.filter(([x, y]) => ground.net.decide(net, x) === y).length;
  return share(right, t.length);
};
const list = (order) => `[${order.join(", ")}]`;

// two swaps of outputs, one after the other: a cycle of three, which no single swap undoes
const swapped = make.fault.plant(t.reference, "swapped_outputs", { rows: [0, 1] });
const cycle = make.fault.plant(swapped, "swapped_outputs", { rows: [1, 2] });
console.log(`agreement ${agreement(cycle)}`);
for (const [name, repair] of [["invisible", invisible], ["fromReading", fromReading]]) {
  const [net, move] = repair(cycle, spec, t.domain);
  console.log(`${name}:`, net === null ? "not repaired" : `${move[0]} ${list(move[1])}`);
}

import { ground, make, search } from "@fastwsp/fastwsp";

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

const faults = [
  ["hot_unit", make.fault.plant(t.reference, "hot_unit", { unit: 3 })],
  ["output_bias", make.fault.plant(t.reference, "output_bias", { row: 0 })],
  ["swapped_outputs", make.fault.plant(t.reference, "swapped_outputs", { rows: [1, 2] })],
];
for (const [name, faulty] of faults) {
  const before = agreement(faulty);
  const [net, move] = search.repair.visible(faulty, spec, t.domain);
  if (net === null) {
    console.log(`${name}: agreement ${before}, not repaired`);
  } else {
    console.log(`${name}: agreement ${before} -> ${agreement(net)}, by the program`);
    console.log(move[1]);
  }
}

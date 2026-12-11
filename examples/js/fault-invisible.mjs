import { ground, make } from "@fastwsp/fastwsp";

const d7 = make.data.fromRule("D7");
const healthy = d7.reference;
const faults = [["hot_unit", { unit: 1 }], ["output_bias", { row: 1 }],
                ["swapped_outputs", { rows: [1, 2] }], ["mirrored_inputs", { columns: [0, 1] }]];
for (const [kind, place] of faults) {
  const faulty = make.fault.plant(healthy, kind, place);
  const right = d7.points.filter(([x, y]) => ground.net.decide(faulty, x) === y).length;
  const invisible = make.fault.isInvisible(faulty, healthy);
  console.log(`${kind}: invisible ${invisible}, right on ${right} of ${d7.points.length}`);
}
console.log("healthy against itself: invisible", make.fault.isInvisible(healthy, healthy));

import { law, make } from "@fastwsp/fastwsp";

const healthy = make.data.fromRule("D5").reference;
// a count crosses into JavaScript as decimal text; editShare takes it as a BigInt
const total = BigInt(law.count.params(healthy.widths));
const bias = make.fault.plant(healthy, "output_bias", { row: 1 });
const swap = make.fault.plant(healthy, "swapped_outputs", { rows: [0, 1] });
for (const [name, faulty] of [["output_bias", bias], ["swapped_outputs", swap]]) {
  const changed = law.count.editSize(healthy, faulty);
  console.log(name, "changed", changed, "share", law.count.editShare(changed, total));
}

import { ground } from "@fastwsp/fastwsp";
const { Edit, apply } = ground.edit;

const net = ground.text.parse("arch 2-1 linear\nL1.W[:, :] = [1, 2]");
const edit = new Edit("L1.W[:, :] *= 3\nL1.W[0, 1] -= 1\nL1.b[0] = 1/2");
console.log(edit.length, "statements");
console.log(ground.text.render(apply(net, edit)));

try {
  apply(net, "L1.W[0, 2] = 1\nL2.b[0] = 0");
} catch (e) {
  for (const [line, reason] of e.errors) console.log(`line ${line}: ${reason}`);
}

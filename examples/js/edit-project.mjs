import { ground } from "@fastwsp/fastwsp";

const net = ground.text.parse("arch 2-3 linear\nL1.W[:, :] = [3, 1, 0, 1, 0, 1]");
const edit = ground.edit.projectOut(net, "L1", [1, 2, 2], [0]);
console.log(String(edit));
console.log(ground.text.render(ground.edit.apply(net, edit)));

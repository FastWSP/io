import { ground, law } from "@fastwsp/fastwsp";
const { forward } = ground.net;

const net = ground.text.parse(`arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, 0, 1]
L1.b[:] = [0, -1]
L2.W[:, :] = [2, 3]`);
const swapped = law.sym.permute(net, "L1", [1, 0]);
console.log(ground.text.render(swapped));
console.log("before", ...forward(net, [3, 2]), "after", ...forward(swapped, [3, 2]));

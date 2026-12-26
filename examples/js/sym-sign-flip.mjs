import { ground, law } from "@fastwsp/fastwsp";
const { forward } = ground.net;

const net = ground.text.parse(`arch 2-2-1 tanh linear
L1.W[:, :] = [1, -1, 1/2, 1]
L1.b[:] = [0, -1]
L2.W[:, :] = [2, 3]`);
const flipped = law.sym.flip(net, "L1", 1);
console.log(ground.text.render(flipped));
const [before, after] = [forward(net, [3, 2], "float"), forward(flipped, [3, 2], "float")];
console.log("before", ...before, "after", ...after);

try {
  law.sym.flip(ground.text.parse("arch 1-1-1 relu linear\nL1.W[0, 0] = 1"), "L1", 0);
} catch (e) {
  console.log(e.name, e.message);
}

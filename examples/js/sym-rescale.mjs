import { ground, law } from "@fastwsp/fastwsp";
const { forward } = ground.net;

const net = ground.text.parse(`arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, 0, 1]
L1.b[:] = [0, -1]
L2.W[:, :] = [2, 3]`);
const scaled = law.sym.rescale(net, "L1", 0, 2);
console.log(ground.text.render(scaled));
console.log("before", ...forward(net, [3, 2]), "after", ...forward(scaled, [3, 2]));

try {
  law.sym.rescale(net, "L1", 0, -1);
} catch (e) {
  console.log(e.name, e.message);
}

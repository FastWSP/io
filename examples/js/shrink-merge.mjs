import { ground, know } from "@fastwsp/fastwsp";
const { forward } = ground.net;

const net = ground.text.parse(`arch 1-2-1 relu linear
L1.W[:, :] = [1, 2]
L1.b[:] = [-1, -2]
L2.W[:, :] = [3, 1]`);
const merged = know.shrink.mergeDuplicates(net);
console.log(ground.text.render(merged));
console.log("at x = 3:", ...forward(net, [3]), "before,", ...forward(merged, [3]), "after");

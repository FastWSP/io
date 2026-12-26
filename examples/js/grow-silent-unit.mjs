import { ground, law, make } from "@fastwsp/fastwsp";

const net = ground.text.parse(`arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L1.b[:] = [0, 0]
L2.W[:, :] = [1, 1]
L2.b[:] = [0]`);
const wider = make.grow.addSilentUnit(net, "L1", [5, -7], 3);
console.log(ground.text.render(wider));
console.log("weights:", net.weights().length, "->", wider.weights().length);
const square = [[0, 1, 2, 3], [0, 1, 2, 3]];
console.log("same function on 0..3 x 0..3:", law.table.sameFunction(net, wider, square));

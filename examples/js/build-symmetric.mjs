import { ground, make } from "@fastwsp/fastwsp";
const { compileSymmetric, parity } = make.build;

// majority of three bits: f(s) for s = 0, 1, 2, 3 bits on
const net = compileSymmetric([0, 0, 1, 1]);
console.log(ground.text.render(net));
for (const x of [[0, 0, 0], [0, 1, 0], [1, 0, 1], [1, 1, 1]]) {
  console.log(...x, "->", ground.net.forward(net, x)[0]);
}
console.log("[0, 1, 0, 1] is parity(3):", compileSymmetric([0, 1, 0, 1]).equals(parity(3)));

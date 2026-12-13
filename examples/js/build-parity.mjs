import { ground, make } from "@fastwsp/fastwsp";

const net = make.build.parity(3);
console.log(ground.text.render(net));
for (let i = 0; i < 8; i++) {
  const x = [(i >> 2) & 1, (i >> 1) & 1, i & 1];
  console.log(...x, "->", ground.net.forward(net, x)[0]);
}

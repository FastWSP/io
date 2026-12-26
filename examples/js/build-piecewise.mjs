import { ground, make } from "@fastwsp/fastwsp";

const net = make.build.curve([[0, 0], [1, 2], [3, 3]]);
console.log(ground.text.render(net));
for (const x of [-1, 0, "1/2", 1, 2, 3, 4]) {
  console.log(`f(${x}) =`, ground.net.forward(net, [x])[0]);
}

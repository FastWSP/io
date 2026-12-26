import { ground, make } from "@fastwsp/fastwsp";

const net = make.build.step([2, -1], 3);
console.log(ground.text.render(net));
for (const [x, y] of [[2, 1], [1, 0], ["7/4", 1]]) {
  console.log(`2*${x} - ${y} >= 3 ->`, ground.net.forward(net, [x, y])[0]);
}

try {
  make.build.step(["1/2"], 1);
} catch (e) {
  console.log(e.name, e.message);
}

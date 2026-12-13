import { ground, make } from "@fastwsp/fastwsp";
const { forward } = ground.net;

const net = make.build.softStep(2, 4);
console.log(ground.text.render(net));
for (const x of [1, 2, 3]) console.log(`x = ${x}: ${forward(net, [x], "float")[0].toFixed(6)}`);
console.log(`miss at 3: ${(1 - forward(net, [3], "float")[0]).toFixed(6)}`);

try {
  forward(net, [3]);
} catch (e) {
  console.log(e.name, e.message);
}

import { ground, make } from "@fastwsp/fastwsp";
const { forward } = ground.net;

const net = ground.text.parse(`arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L1.b[:] = [0, 0]
L2.W[:, :] = [1, 1]
L2.b[:] = [0]`);
const deeper = make.grow.addNearIdentityLayer(net, "L1", "1/10");
console.log(ground.text.render(deeper));
console.log("before at (3, 1):", forward(net, [3, 1])[0]);
console.log(`after at (3, 1): ${forward(deeper, [3, 1], "float")[0].toFixed(9)}`);

try {
  forward(deeper, [3, 1]);
} catch (e) {
  console.log(e.name, e.message);
}

import { ground } from "@fastwsp/fastwsp";

const net = ground.text.parse(`arch 2-1 linear
L1.W[:, :] = [1/2, -3]
L1.b[:] = [0.25]`);
console.log(ground.text.render(net));
console.log(ground.text.render(net, "sparse"));

try {
  ground.text.parse("arch 2-1 linear\nL1.W[:, :] = [1, 2, 3]\nL1.b[:] = [0]");
} catch (e) {
  console.log(e.name, e.message);
}

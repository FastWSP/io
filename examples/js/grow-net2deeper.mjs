import { ground, law, make } from "@fastwsp/fastwsp";

const net = ground.text.parse(`arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L1.b[:] = [0, 0]
L2.W[:, :] = [1, 1]
L2.b[:] = [0]`);
const plain = make.grow.addIdentityLayer(net, "L1");
const paired = make.grow.addIdentityLayer(net, "L2", true);
console.log(ground.text.render(plain));
console.log("paired after L2:", ...paired.names, `[${paired.widths.join(", ")}]`);
const domain = [[-3, -2, -1, 0, 1, 2, 3], [-3, -2, -1, 0, 1, 2, 3]];
const same = [plain, paired].map((n) => law.table.sameFunction(net, n, domain));
console.log("same function:", ...same);

try {
  make.grow.addIdentityLayer(net, "L2");
} catch (e) {
  console.log(e.name, e.message);
}

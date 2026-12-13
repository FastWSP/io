import { ground, law } from "@fastwsp/fastwsp";
const { canonical, permute, rescale } = law.sym;

const net = ground.text.parse(`arch 2-2-1 relu linear
L1.W[:, :] = [1/2, -1, 0, 2]
L1.b[:] = [0, -1]
L2.W[:, :] = [2, 3]`);
const moved = rescale(permute(net, "L1", [1, 0]), "L1", 0, 3);
console.log("equal", net.equals(moved));
console.log("same canonical form", canonical(net).equals(canonical(moved)));
console.log(ground.text.render(canonical(net)));

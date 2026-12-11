import { ground } from "@fastwsp/fastwsp";
const { Address } = ground.net;

const net = ground.text.parse(`arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, 1/2, 3]
L1.b[:] = [0, -2]
L2.W[:, :] = [2, -1]`);
console.log("widths", ...net.widths);
console.log("acts", ...net.acts);
console.log("names", ...net.names);
console.log(String(new Address("L1", 1, 0)), "=", net.get(new Address("L1", 1, 0)));
console.log(String(new Address("L1", 1)), "=", net.get(new Address("L1", 1)));
console.log("weights", ...net.weights());

import { ground, law, make } from "@fastwsp/fastwsp";

const written = make.data.fromRule("D5").reference;
const drawn = ground.net.Network.random(written.widths, 20261204);
for (const [name, net] of [["written", written], ["random", drawn]]) {
  const [zeros, distinct] = law.count.signature(net);
  console.log(name, "zeros", zeros, "distinct", distinct);
}

import { ground, make } from "@fastwsp/fastwsp";
const { conj, disj, neg, xor } = make.build;
const { forward } = ground.net;

console.log(ground.text.render(xor()));
const pairs = [[0, 0], [0, 1], [1, 0], [1, 1]];
for (const [name, net] of [["AND", conj(2)], ["OR", disj(2)], ["XOR", xor()]]) {
  console.log(name, "on 00 01 10 11:", ...pairs.map(([a, b]) => forward(net, [a, b])[0]));
}
console.log("NOT on 0 1:", ...[0, 1].map((a) => forward(neg(), [a])[0]));

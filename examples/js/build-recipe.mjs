import { ground, make } from "@fastwsp/fastwsp";
const { Recipe, realize } = make.build;

const xnor = new Recipe("then(xor(), neg())");
const net = realize(xnor);
console.log(String(xnor), "is", xnor.length, "characters");
console.log(ground.text.render(net));
const outputs = [[0, 0], [0, 1], [1, 0], [1, 1]].map((x) => ground.net.forward(net, x)[0]);
console.log("on 00 01 10 11:", ...outputs);

const big = new Recipe("parity(8)");
const size = ground.text.length(realize(big));
console.log(String(big), "is", big.length, "characters; its network's text is", size);

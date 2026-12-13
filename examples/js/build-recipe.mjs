import { ground, make } from "@fastwsp/fastwsp";
const { Recipe, realize } = make.build;

const xnor = new Recipe("then(xor(), neg())");
const net = realize(xnor);
console.log(String(xnor), "is", xnor.length, "characters");
console.log(ground.text.render(net));
console.log("on 00 01 10 11:", ...[[0, 0], [0, 1], [1, 0], [1, 1]].map((x) => ground.net.forward(net, x)[0]));

const big = new Recipe("parity(8)");
console.log(String(big), "is", big.length, "characters; its network's text is", ground.text.length(realize(big)));

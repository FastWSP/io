import { ground, make } from "@fastwsp/fastwsp";
const { length, parse, render } = ground.text;

const net = parse("arch 2-1 linear\nL1.W[:, :] = [1/3, 0]");
console.log(render(net, "sparse"));
console.log("dense", length(net));
console.log("sparse", length(net, "sparse"));
console.log("dense, 4 decimals", length(net, "dense", 4));

const d5 = make.data.fromRule("D5").reference;
console.log("D5 dense", length(d5), "sparse", length(d5, "sparse"));

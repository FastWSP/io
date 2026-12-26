import { ground, make } from "@fastwsp/fastwsp";

// a multiplexer: x0 picks x1 (when 0) or x2 (when 1); inputs 000 to 111
const table = [0, 0, 1, 1, 0, 1, 0, 1];
const net = make.build.compileTruthTable(table, 0, 2);
console.log(ground.text.render(net));
console.log("table:    ", ...table);
const bits = (i) => [(i >> 2) & 1, (i >> 1) & 1, i & 1];
console.log("decisions:", ...table.map((_, i) => ground.net.decide(net, bits(i))));

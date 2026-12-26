import { ground, make } from "@fastwsp/fastwsp";

// a weight crosses into JavaScript as decimal text, so a weight past 2^53 stays exact
console.log("priority(3)", `[${make.build.priority(3).join(", ")}]`);
const layer = make.build.priorityLayer(3);
console.log(ground.text.render(layer));
for (const z of [[0, 1, 1], [1, 1, 1], [0, 0, 1], [0, 0, 0]]) {
  console.log(...z, "->", ...ground.net.forward(layer, z));
}

try {
  make.build.priority(128);
} catch (e) {
  console.log(e.name, e.message);
}

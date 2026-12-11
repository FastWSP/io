import { ground } from "@fastwsp/fastwsp";

const seed = new ground.seed.Seed(20261204);
for (const k of [0, 1, 2, 1000000]) {
  console.log("data.split", k, String(seed.draw("data.split", k)));
}
console.log("net.random", 0, String(seed.draw("net.random", 0)));

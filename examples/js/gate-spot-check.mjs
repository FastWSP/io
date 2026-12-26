import { ground } from "@fastwsp/fastwsp";
const { parse } = ground.text;

// what AND should give at three inputs
const cases = [[[0, 0], [0]], [[1, 1], [1]], [[1, 0], [0]]];
const written = parse(
  "arch 2-1-1 relu linear\nL1.W[:, :] = [1, 1]\nL1.b[:] = [-1]\nL2.W[:, :] = [1]",
);
console.log("wrong:", `[${ground.gate.spotCheck(written, cases).join(", ")}]`);
const noBias = parse("arch 2-1-1 relu linear\nL1.W[:, :] = [1, 1]\nL2.W[:, :] = [1]");
console.log("wrong:", `[${ground.gate.spotCheck(noBias, cases).join(", ")}]`);

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const xor = ground.text.parse(
  "arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n" +
    "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]",
);
const cases = [
  [[0, 1], [1]], // the stated outputs; a number would state the decision
  [[1, 1], [1]],
];
// The second statement is wrong about XOR, so the check names it.
assert.deepEqual(ground.gate.spotCheck(xor, cases), [1]);

import assert from "node:assert/strict";
import { ground, law } from "@fastwsp/fastwsp";

const xor = ground.text.parse(
  "arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n" +
    "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]",
);
// Of its 9 weights and biases, 2 are zero, and 4 values are distinct: 1, 0, −1 and −2.
assert.deepEqual(law.count.signature(xor), ["2/9", 4]);

import assert from "node:assert/strict";
import { ground, law } from "@fastwsp/fastwsp";

const xor = ground.text.parse(
  "arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n" +
    "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]",
);
const swapped = law.sym.permute(xor, "L1", [1, 0]);
const bits = [[0, 1], [0, 1]];
// Other weights, the same function.
assert.ok(!swapped.equals(xor));
assert.ok(law.table.sameFunction(swapped, xor, bits));

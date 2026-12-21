import assert from "node:assert/strict";
import { ground, law } from "@fastwsp/fastwsp";

const xor = ground.text.parse(
  "arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n" +
    "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]",
);
const { rescale } = law.sym;
const bits = [[0, 1], [0, 1]];
const scaled = rescale(xor, "L1", 1, 3);
assert.ok(law.table.sameFunction(scaled, xor, bits));
// relu(−3z) is not −3 relu(z): a negative factor is refused on a relu unit.
assert.throws(() => rescale(xor, "L1", 1, -3));

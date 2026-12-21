import assert from "node:assert/strict";
import { ground, law } from "@fastwsp/fastwsp";

const xor = ground.text.parse(
  "arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n" +
    "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]",
);
const { canonical, symmetricCopy } = law.sym;
const copy = symmetricCopy(xor, 2026);
const bits = [[0, 1], [0, 1]];
assert.ok(law.table.sameFunction(copy, xor, bits));
assert.ok(canonical(copy).equals(canonical(xor)));
// The same seed draws the same copy.
assert.ok(symmetricCopy(xor, 2026).equals(copy));

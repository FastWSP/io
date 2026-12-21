import assert from "node:assert/strict";
import { ground, law } from "@fastwsp/fastwsp";

const xor = ground.text.parse(
  "arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n" +
    "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]",
);
const { sameFunction } = law.table;
const sum = ground.text.parse("arch 2-1 linear\nL1.W[:, :] = [1, 1]\nL1.b[:] = [0]");
// On {0, 1}² they differ at (1, 1); on the points with one bit set they agree.
assert.ok(!sameFunction(xor, sum, [[0, 1], [0, 1]]));
assert.ok(sameFunction(xor, sum, [[1], [0]]));

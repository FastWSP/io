import assert from "node:assert/strict";
import { ground, law } from "@fastwsp/fastwsp";

const { flip } = law.sym;
// A linear hidden layer is odd, so negating a unit in and out keeps the function.
const net = ground.text.parse(
  "arch 2-2-1 linear linear\nL1.W[:, :] = [1, 2, 3, 4]\nL1.b[:] = [1, 0]\n" +
    "L2.W[:, :] = [1, -1]\nL2.b[:] = [0]",
);
const grid = [[-1, 0, 2], [-1, 0, 2]];
assert.ok(law.table.sameFunction(flip(net, "L1", 0), net, grid));
// relu is not odd: refused.
const relu = ground.text.parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 2, 3, 4]\nL2.W[:, :] = [1, -1]");
assert.throws(() => flip(relu, "L1", 0));

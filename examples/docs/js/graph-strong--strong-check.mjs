import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rows, StrongComponents, strongCheck, strongComponents } = ground.graph;

const rows = new Rows(3, [0, 1, 2], [1, 2, 0], [1, 1, 1]);
const parts = strongComponents(rows);
strongCheck(rows, parts);
// Another true witness passes: the tree out of 0 is 0 -> 1 -> 2 either way, and the cycle
// may be named from any of its nodes.
const other = StrongComponents.fromParts(
  [0, 0, 0], [0, 0, 1], [0, 1, 2], [0, 2, 0], [0, 2, 1], [1, 2, 0]
);
strongCheck(rows, other);
// A cycle with a step the rows do not hold is refused.
const forged = StrongComponents.fromParts(
  [0, 0, 0], [0, 0, 1], [0, 1, 2], [0, 2, 0], [0, 2, 1], [0, 2, 1]
);
assert.throws(() => strongCheck(rows, forged));
for (const value of [rows, parts, other, forged]) value.free();

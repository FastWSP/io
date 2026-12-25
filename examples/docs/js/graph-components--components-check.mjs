import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Components, Rows, components, componentsCheck } = ground.graph;

const rows = new Rows(3, [0, 2], [1, 1], [1, 1]);
const parts = components(rows);
componentsCheck(rows, parts);
// Another true witness of the same parts passes: 2 hung under 1.
const other = Components.fromParts([0, 0, 0], [0, 0, 1], [0, 1, 2]);
componentsCheck(rows, other);
// A parent edge the rows do not hold is refused: 2 hung under 0.
const forged = Components.fromParts([0, 0, 0], [0, 0, 0], [0, 1, 1]);
assert.throws(() => componentsCheck(rows, forged));
for (const value of [rows, parts, other, forged]) value.free();

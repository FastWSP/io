import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rows, components, componentsCheck } = ground.graph;

// A triangle 0 -> 1 -> 2 -> 0 joined to the pair 3 <-> 4, and 5 pointing at 4.
const rows = new Rows(6, [0, 1, 2, 2, 3, 4, 5], [1, 2, 0, 3, 4, 3, 4], [1, 1, 1, 1, 1, 1, 1]);
const parts = components(rows);
assert.equal(parts.count(), 1);
assert.deepEqual([...parts.labels()], [0, 0, 0, 0, 0, 0]);
assert.deepEqual([...parts.parents()], [0, 0, 1, 2, 3, 4]);
assert.deepEqual([...parts.depths()], [0, 1, 2, 3, 4, 5]);
componentsCheck(rows, parts);
rows.free();
parts.free();

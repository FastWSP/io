import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rows, components, componentsCheck } = ground.graph;

// 0 -> 1 -> 2, and 3 alone: read without direction, two parts.
const rows = new Rows(4, [0, 1], [1, 2], [1, 1]);
const parts = components(rows);
assert.deepEqual([parts.nodes(), parts.count()], [4, 2]);
assert.deepEqual([...parts.labels()], [0, 0, 0, 3]);
assert.deepEqual([...parts.parents()], [0, 0, 1, 3]);
assert.deepEqual([...parts.depths()], [0, 1, 2, 0]);
componentsCheck(rows, parts);
rows.free();
parts.free();

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rows, strongCheck, strongComponents } = ground.graph;

// A triangle 0 -> 1 -> 2 -> 0 pointing at the pair 3 <-> 4, and 5 pointing at 4.
const rows = new Rows(6, [0, 1, 2, 2, 3, 4, 5], [1, 2, 0, 3, 4, 3, 4], [1, 1, 1, 1, 1, 1, 1]);
const parts = strongComponents(rows);
assert.deepEqual([parts.nodes(), parts.count()], [6, 3]);
assert.deepEqual([...parts.part()], [1, 1, 1, 2, 2, 0]);
assert.deepEqual([...parts.outParent()], [0, 0, 1, 3, 3, 5]);
assert.deepEqual([...parts.outDepth()], [0, 1, 2, 0, 1, 0]);
assert.deepEqual([...parts.inParent()], [0, 2, 0, 3, 3, 5]);
assert.deepEqual([...parts.inDepth()], [0, 2, 1, 0, 1, 0]);
assert.deepEqual([...parts.cycle()], [0, 1, 2]);
assert.deepEqual([...parts.order()], [5, 0, 1, 2, 3, 4]);
strongCheck(rows, parts);
rows.free();
parts.free();

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rows, strongCheck, strongComponents } = ground.graph;

// 0 <-> 1 -> 2, and 2 -> 2: two parts, the pair first, and the loop at 2 is not the cycle
// named, the pair's part having the lower number.
const rows = new Rows(3, [0, 1, 1, 2], [1, 0, 2, 2], [1, 1, 1, 1]);
const parts = strongComponents(rows);
assert.deepEqual([...parts.part()], [0, 0, 1]);
assert.deepEqual([...parts.cycle()], [0, 1]);
strongCheck(rows, parts);
rows.free();
parts.free();

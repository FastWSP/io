import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { clauses } = ground.logic;

const text = "statement p\nreal x\nc: p implies x < 100\n";
const [statements, rows, definitions, found, tops] = clauses(text);
assert.deepEqual([statements, rows.length, definitions], [1, 1, 1]);
assert.deepEqual(found, [[-3, -1, 2], [3, 1], [3, -2]]);
assert.deepEqual(tops, [3]);

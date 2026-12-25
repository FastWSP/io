import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { clauses } = ground.logic;

const text = "real x\nreal y\na: x + 1/2 y >= 1/2\nb: 4 x > 2 - 2 y\n";
const [, rows, definitions, , tops] = clauses(text);
// Both claims ask about the one row 2 x + y, at 1: at least it, and above it.
assert.equal(rows.length, 2);
assert.deepEqual(rows[0], [["2", "1"], "1", true]);
assert.deepEqual(rows[1], [["2", "1"], "1", false]);
assert.deepEqual([tops, definitions], [[-1, -2], 0]);

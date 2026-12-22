import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rows, propagate } = ground.graph;

// A path 0 → 1 → 2, restarting at 0, damping 1/2, two steps.
const rows = new Rows(3, [0, 1], [1, 2], [1, 1]);
const half = "1/2";
const p = propagate(rows, [[0, "1"]], half, 2);
// Exactly: x₂ = (1/2, 1/4, 1/4). Here every floor is exact, so the slack is 0.
assert.equal(p.lower(0), half);
assert.equal(p.upper(1), "1/4");
assert.equal(p.slack, "0");
// Nodes 1 and 2 are tied exactly, and are given as one group.
assert.deepEqual(p.top(2), [[0], [1, 2]]);

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rows } = ground.graph;

// Three nodes: 0 points to 1 twice as strongly as to 2; 1 points back to 0; 2 points nowhere.
const rows = new Rows(3, [0, 0, 1], [1, 2, 0], [2, 1, 5]);
assert.deepEqual([rows.nodes, rows.edges], [3, 3]);
assert.equal(rows.total(0), "3");
assert.equal(rows.share(0, 1), "2/3");
assert.equal(rows.share(1, 0), "1");
assert.equal(rows.total(2), "0"); // a row of no weight: what reaches 2 goes no further

// Exact weights: each row is scaled by the least common multiple of its denominators.
const half = "1/2";
const same = Rows.fromWeights(3, [0, 0, 1], [1, 2, 0], ["1", half, "1"]);
assert.equal(same.share(0, 1), "2/3");

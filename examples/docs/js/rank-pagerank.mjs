import assert from "node:assert/strict";
import { ground, measure } from "@fastwsp/fastwsp";
const { Rows } = ground.graph;
const { pagerank } = measure.rank;

// 0 points to 1 and 2 alike; each points back to 0, and 1 to 3 as well.
const rows = new Rows(4, [0, 0, 1, 1, 2], [1, 2, 0, 3, 0], [1, 1, 1, 1, 1]);
const [from0, d] = [[[0, "1"]], "17/20"];
// 1 and 2 are reached alike, so their PageRanks are equal: one group, never split.
let pr = pagerank(rows, from0, d, 2, 1000);
assert.deepEqual(pr.groups, [[0], [1, 2]]);
assert.ok(!pr.decided);
// 0 is proved first, and 3 last of all.
pr = pagerank(rows, from0, d, 4, 1000);
assert.deepEqual(pr.groups, [[0], [1, 2], [3]]);
assert.ok(pr.estimate(3) + pr.radius < pr.estimate(2) - pr.radius);

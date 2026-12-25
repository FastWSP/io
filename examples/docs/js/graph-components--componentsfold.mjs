import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { ComponentsFold } = ground.graph;

const left = new ComponentsFold(4);
assert.ok(left.push(0, 1)); // joined two parts: kept
assert.ok(!left.push(1, 0)); // already joined: not kept
const right = new ComponentsFold(4);
assert.ok(right.push(3, 2));
assert.ok(right.push(2, 1));
left.merge(right);
assert.deepEqual([left.nodes(), left.count()], [4, 1]);
const parts = left.finish();
assert.deepEqual([...parts.labels()], [0, 0, 0, 0]);
assert.deepEqual([...parts.parents()], [0, 0, 1, 2]);
assert.deepEqual([...parts.depths()], [0, 1, 2, 3]);
assert.throws(() => left.push(0, 4)); // no node 4
for (const value of [left, right, parts]) value.free();

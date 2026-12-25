import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Matching, matching, verifyMatching } = ground.assign;

const pairs = [[0, 0], [1, 0]];
const m = matching(2, 1, pairs);
assert.deepEqual(verifyMatching(2, 1, pairs, m), []);
const two = new Matching(2, 1, [[0, 0], [1, 0]], [], [0]);
assert.ok(verifyMatching(2, 1, pairs, two).length > 0);
for (const v of [m, two]) v.free();

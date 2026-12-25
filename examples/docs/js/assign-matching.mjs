import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { matching, verifyMatching } = ground.assign;

const pairs = [[0, 0], [0, 1], [1, 0], [2, 0]];
const m = matching(3, 3, pairs);
assert.deepEqual([m.size, m.coverLeft, m.coverRight], [2, [0], [0]]);
assert.deepEqual(verifyMatching(3, 3, pairs, m), []);
assert.throws(() => matching(1, 1, [[0, 1]]), { name: "OutsideDomain" });
m.free();

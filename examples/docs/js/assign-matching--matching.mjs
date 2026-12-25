import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Matching } = ground.assign;

const m = new Matching(1, 1, [[0, 0]], [0], []);
assert.deepEqual([m.left, m.right, m.size], [1, 1, 1]);
assert.deepEqual([m.pairs, m.coverLeft], [[[0, 0]], [0]]);
assert.deepEqual(m.coverRight, []);
assert.equal(m.bytes().length, 82);
const back = Matching.read(m.bytes());
assert.deepEqual(back.bytes(), m.bytes());
assert.equal(m.digest(), "9a28d9077b592ca83b0df749b5f9bb0830ad52f75c076e67695bbe4f986fc4a4");
assert.throws(() => new Matching(2, 2, [[1, 0], [0, 1]], [], []), { name: "OutsideDomain" });
for (const v of [m, back]) v.free();

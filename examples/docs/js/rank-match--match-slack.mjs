import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Collection, matchSlack } = measure.rank;

const c = new Collection();
for (const d of [[0, 1, 1], [1, 2], [2, 2, 3]]) c.add(d);
// Terms 0 and 3 are each in one document of three; term 1 is in two, and cannot add.
assert.equal(matchSlack(c, [3, 1, 0]), 6);
assert.equal(matchSlack(c, [0, 0, 3]), 9);
assert.deepEqual([matchSlack(c, [1]), matchSlack(c, [])], [0, 0]);
c.free();

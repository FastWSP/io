import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Confusion } = measure.score;

const t = new Confusion(2);
t.addAll([0, 0, 1], [0, 1, 1]);
assert.deepEqual([t.items, t.agreed], [3, 2]);
const one = t.class(1);
assert.equal(one.precision, "1/2");
assert.equal(t.pooled, "2/3");
for (const value of [one, t]) value.free();

import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { confusion } = measure.score;

const t = confusion([0, 0, 0, 1, 1, 1, 2, 2], [0, 0, 1, 1, 1, 1, 0, 1], 3);
const [one, two, mean] = [t.class(1), t.class(2), t.meanF1()];
assert.equal(one.f1, "3/4");
assert.equal(two.precision, undefined);
assert.equal(mean.overAll, "17/36");
for (const value of [one, two, mean, t]) value.free();

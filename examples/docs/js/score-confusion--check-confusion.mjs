import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { checkConfusion, confusion } = measure.score;

const [truth, given] = [[0, 1, 1], [0, 0, 1]];
const [right, wrong] = [confusion(truth, given, 2), confusion(given, truth, 2)];
assert.ok(checkConfusion(truth, given, right));
assert.ok(!checkConfusion(truth, given, wrong));
for (const value of [right, wrong]) value.free();

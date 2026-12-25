import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { WideRational, checkNearestExact } = ground.wide;

const [one, third, half] = ["1", "1/3", "1/2"].map((text) => WideRational.parse(text, 64));
assert.ok(checkNearestExact(one, one));
// 1/3 is no float's value; and the nearest to a half is not 1.
assert.ok(!checkNearestExact(third, third));
assert.ok(!checkNearestExact(half, one));
for (const value of [one, third, half]) value.free();

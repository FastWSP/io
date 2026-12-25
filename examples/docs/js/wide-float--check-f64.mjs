import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { WideRational, checkF64 } = ground.wide;

const third = WideRational.parse("1/3", 64);
assert.ok(checkF64(third, 0.33333333333333337, "ceiling", "refuse"));
assert.ok(!checkF64(third, 0.3333333333333333, "ceiling", "refuse"));
assert.ok(checkF64(third, 0.3333333333333333, "floor", "refuse"));
third.free();

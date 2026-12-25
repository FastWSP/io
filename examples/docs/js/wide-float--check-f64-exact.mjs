import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { WideRational, checkF64Exact } = ground.wide;

const tenth = WideRational.parse("1/10", 64);
// The exact value of 0.1, the float just above a tenth.
const above = WideRational.parse("3602879701896397/36028797018963968", 64);
assert.ok(checkF64Exact(tenth, above, "ceiling", "refuse"));
assert.ok(!checkF64Exact(tenth, above, "floor", "refuse"));
// A tenth is no float's value.
assert.ok(!checkF64Exact(tenth, tenth, "ceiling", "refuse"));
for (const value of [tenth, above]) value.free();

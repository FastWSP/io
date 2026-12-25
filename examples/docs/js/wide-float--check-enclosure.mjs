import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { WideRational, checkEnclosure } = ground.wide;

const third = WideRational.parse("1/3", 64);
assert.ok(checkEnclosure(third, 0.3333333333333333, 0.33333333333333337, "refuse"));
assert.ok(!checkEnclosure(third, 0.3333333333333333, 0.3333333333333333, "refuse"));
assert.ok(!checkEnclosure(third, 0.3333333333333333, 0.33333333333333337, "largest"));
third.free();

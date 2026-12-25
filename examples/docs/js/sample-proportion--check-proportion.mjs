import assert from "node:assert/strict";
import { ground, measure } from "@fastwsp/fastwsp";
const { Rational } = ground.num;
const { Proportion, checkProportion, proportion } = measure.sample;

const alpha = "1/20";
const limits = proportion(3, 10, alpha, 8, 64);
assert.ok(checkProportion(limits, 64));
const step = new Rational(1, 256);
const lower = Rational.parse(limits.lower).add(step);
const moved = new Proportion(3, 10, alpha, 8, lower.toString(), limits.upper);
assert.ok(!checkProportion(moved, 64));
for (const value of [limits, step, lower, moved]) value.free();

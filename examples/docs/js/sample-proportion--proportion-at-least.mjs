import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { proportionAtLeast } = measure.sample;

const alpha = "1/20";
assert.ok(proportionAtLeast(30, 30, alpha, "7/8", 64));
assert.ok(!proportionAtLeast(30, 30, alpha, "8/9", 64));

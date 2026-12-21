import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { se } = measure.stat;

// √(1/2 · 1/2 / 100) = 0.05
assert.ok(Math.abs(se("1/2", 100) - 0.05) < 1e-12);
assert.throws(() => se("1/2", 0));

import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Quantile, checkQuantile, quantile } = measure.sample;

const sample = [1, 2, 4, 8, 16];
const q = quantile(sample, "2/5", 6);
const shuffled = [8, 1, 16, 4, 2];
assert.ok(checkQuantile(shuffled, q));
const forged = new Quantile(q.rule, q.p, q.count, q.lowerIndex, q.upperIndex, q.weight,
  q.lower, q.upper, "3");
assert.ok(!checkQuantile(sample, forged));
q.free();
forged.free();

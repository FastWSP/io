import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Quantile, quantile } = measure.sample;

const sample = [1, 2, 3, 4];
const median = quantile(sample, "1/2", 7);
assert.equal(median.value, "5/2");
assert.equal(median.bytes().length, 208);
const back = Quantile.read(median.bytes());
assert.ok(back.equals(median));
median.free();
back.free();

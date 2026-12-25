import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { verifyReading } = ground.num;

const [lo, hi] = ["9/20", "11/20"];
const q = "1/2";
assert.deepEqual(verifyReading("0.5", q, lo, hi, "cannot-tell"), []);
assert.ok(verifyReading("0.5", q, lo, hi, "below").length > 0);
assert.ok(verifyReading("0.50", q, lo, hi, "cannot-tell").length > 0);

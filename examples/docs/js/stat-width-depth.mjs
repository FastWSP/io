import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { depth, width } = measure.stat;

const q = "1/4";
// Two fresh candidates: 1 − (3/4)²
assert.equal(width(q, 2), "7/16");
// One candidate revised once, a revision succeeding half the time: 1 − (3/4)(1/2)
assert.equal(depth(q, "1/2", 2), "5/8");

import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { offer } = measure.stat;

// 1 − (1 − 1/2)³
assert.equal(offer("1/2", 3), "7/8");
assert.throws(() => offer("1/2", 0)); // no candidates: refused

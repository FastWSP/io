import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { selective } = measure.stat;

const s = selective([1, null, 0, 2], [1, 1, 1, 2]);
assert.deepEqual([s.right, s.wrong, s.asked], [2, 1, 1]);
assert.equal(s.coverage, "3/4");
assert.equal(s.risk, "1/3"); // wrong among the answered

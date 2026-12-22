import assert from "node:assert/strict";
import { law } from "@fastwsp/fastwsp";
const { roundingShift } = law.count;

const x = [1, -2, 3];
assert.equal(roundingShift(x, 3), "7/2000");

import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { cumulatedGain } = measure.rank;

// Their example G' and CG'.
const g = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0];
assert.deepEqual([...cumulatedGain(g)].map(Number), [3, 5, 8, 8, 8, 9, 11, 13, 16, 16]);

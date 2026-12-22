import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { normalizedCumulatedGain } = measure.rank;

// Their G' against their ideal I' = 3, 3, 3, 2, 2, 2, 1, 1, 1, 1: nCG'[2] = 5/6.
const g = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0];
const n = normalizedCumulatedGain(g, [1, 2, 3, 1, 2, 3, 1, 2, 3, 1]);
assert.deepEqual([n[0], n[1], n[9]], ["1", "5/6", "16/19"]);

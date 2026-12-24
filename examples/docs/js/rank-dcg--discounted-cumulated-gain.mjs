import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { discountedCumulatedGain } = measure.rank;

// Their example G', base 2: they print DCG' = 3, 5, 6.89, 6.89, 6.89, 7.28, 7.99, 8.66, 9.61, 9.61.
const g = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0];
const dcg = discountedCumulatedGain(g, 2);
assert.deepEqual([dcg.lo[0], dcg.hi[0]], [3, 3]);
assert.ok(dcg.lo[2] > 6.89 && dcg.hi[2] < 6.90); // 5 + 3 / log₂ 3 = 6.8928…
assert.ok(Math.abs(dcg.lo[9] - 9.61) < 0.005);

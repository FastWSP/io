import assert from "node:assert/strict";
import { ground, measure } from "@fastwsp/fastwsp";
const { Interval } = ground.num;
const { normalizedDiscountedCumulatedGain } = measure.rank;

const g = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0];
const n = normalizedDiscountedCumulatedGain(g, [3, 3, 3, 2, 2, 2, 1, 1, 1, 1], 2);
assert.deepEqual([n.lo[0], n.hi[0]], [1, 1]);
// (3 + 2) / (3 + 3), both sums exact at base 2: the tightest interval around 5/6.
assert.ok(new Interval(n.lo[1], n.hi[1]).equals(Interval.of("5/6")));

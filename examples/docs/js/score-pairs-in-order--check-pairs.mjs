import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { PairsInOrder, checkPairs, pairsInOrder } = measure.score;

const [high, low] = [[1, 2], [1, 2]];
const claim = pairsInOrder(high, low);
assert.ok(checkPairs(high, low, claim, 4));
const forged = new PairsInOrder(2, 1, 1, 2, 2);
assert.ok(!checkPairs(high, low, forged, 4));
assert.throws(() => checkPairs(high, low, claim, 3));
for (const value of [claim, forged]) value.free();

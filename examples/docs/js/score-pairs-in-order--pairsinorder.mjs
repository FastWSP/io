import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { PairsInOrder } = measure.score;

const pairs = new PairsInOrder(6, 2, 4, 4, 3);
assert.equal(pairs.twice, "14");
assert.equal(pairs.share, "7/12");
pairs.free();

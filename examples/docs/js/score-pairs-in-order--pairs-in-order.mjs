import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { pairsInOrder } = measure.score;

const pairs = pairsInOrder(["1/2"], ["1/3", "1/2", "2/3"]);
assert.deepEqual([pairs.greater, pairs.tied, pairs.less], ["1", "1", "1"]);
assert.equal(pairs.share, "1/2");
pairs.free();

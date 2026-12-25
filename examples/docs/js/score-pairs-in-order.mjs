import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { PairsFold } = measure.score;

const fold = new PairsFold();
for (const s of [3, 5, 5, 9]) {
  fold.addHigh(s);
}
for (const s of [1, 5, 7]) {
  fold.addLow(s);
}
const pairs = fold.result();
assert.deepEqual([pairs.greater, pairs.tied, pairs.less], ["6", "2", "4"]);
assert.equal(pairs.share, "7/12");
for (const value of [fold, pairs]) value.free();

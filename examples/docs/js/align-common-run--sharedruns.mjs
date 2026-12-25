import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { SharedRuns, commonRuns } = ground.align;

const [first, second] = [[..."ABCABBA"], [..."CBABAC"]];
const runs = commonRuns(first, second, 2, 2n ** 64n - 1n);
assert.deepEqual(runs.runs, [[0, 2, 2], [3, 2, 2], [5, 1, 2], [5, 3, 2]]);
assert.equal(
  runs.text(),
  "shared-runs\nleast 2\nfirst 7\nsecond 6\nrun 0 2 2\nrun 3 2 2\nrun 5 1 2\nrun 5 3 2\n"
);
runs.check(first, second);
const back = SharedRuns.read(runs.text());
assert.equal(back.text(), runs.text());
for (const v of [runs, back]) v.free();

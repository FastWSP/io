import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { commonRuns } = ground.align;

const first = "a b c d e f g".split(" ");
const second = "x c d e f y".split(" ");
const most = 2n ** 64n - 1n;
// One shared run of four words, at 2 of the first and 1 of the second.
const four = commonRuns(first, second, 4, most);
assert.deepEqual(four.runs, [[2, 1, 4]]);
const five = commonRuns(first, second, 5, most);
assert.equal(five.count, 0);
// One token against one token is four cells.
const one = commonRuns(["a"], ["a"], 1, 4);
assert.throws(() => commonRuns(["a"], ["a"], 1, 3), { name: "OutsideDomain" });
for (const v of [four, five, one]) v.free();

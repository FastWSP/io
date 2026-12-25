import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { cheapest, verifyCheapest } = ground.assign;

const costs = [4, 1, 3, 2, 0, 5, 3, 2, 2];
const answer = cheapest(3, costs);
const [kind, a] = answer;
assert.equal(kind, "found");
assert.deepEqual([a.columns, a.total, a.only], [[1, 0, 2], 5n, true]);
assert.deepEqual([a.rowPrices, a.columnPrices], [[0n, -1n, 0n], [3n, 1n, 2n]]);
assert.deepEqual(verifyCheapest(3, costs, answer), []);
const short = cheapest(1, [null]);
assert.equal(short[0], "short");
for (const v of [a, short[1]]) v.free();

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Assignment } = ground.assign;

const a = new Assignment([0], 7, [0], [7], [0], undefined);
assert.deepEqual([a.side, a.columns, a.total, a.only], [1, [0], 7n, true]);
assert.deepEqual([a.rowPrices, a.columnPrices], [[0n], [7n]]);
assert.deepEqual([a.order, a.second], [[0], undefined]);
assert.equal(a.bytes().length, 91);
const back = Assignment.read(a.bytes());
assert.deepEqual(back.bytes(), a.bytes());
assert.equal(a.digest(), "e2f35541fa04650a92c11ab3f5269d402745dee04efe75558a65ba61823eafc0");
assert.throws(() => new Assignment([2], 0, [0], [0], [0], undefined), { name: "OutsideDomain" });
for (const v of [a, back]) v.free();

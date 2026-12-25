import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Association, order } = ground.tally;

const big = 1n << 50n;
const l = new Association(big - 1n, big, big, 1n << 62n, 1);
const m = new Association(big - 2n, big, big, 1n << 62n, 1);
assert.deepEqual(l.information(), m.information()); // the enclosures cannot tell them apart
assert.equal(order(l, m), 1);
for (const value of [l, m]) value.free();

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { apportion, verifyShares } = ground.pick;

const claims = [46000, 25100, 12210, 8350, 8340];
const seats = (m) => {
  const s = apportion(claims, 21, m);
  const only = s.only;
  s.free();
  return only;
};
assert.deepEqual(seats("hamilton"), [10, 5, 2, 2, 2]);
assert.deepEqual(seats("jefferson"), [11, 6, 2, 1, 1]);
assert.deepEqual(seats("webster"), [9, 5, 3, 2, 2]);
// One seat and two equal claims: both answers are fair, and neither is picked.
const one = [1, 1];
const s = apportion(one, 1, "webster");
assert.deepEqual([s.sure, s.tied, s.open], [[0, 0], [0, 1], 1]);
assert.deepEqual(verifyShares(one, s), []);
s.free();

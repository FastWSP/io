import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { WideRational, checkNearest } = ground.wide;

// the float whose bits are one more than those of x
const nextBits = (x) => {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  view.setBigUint64(0, view.getBigUint64(0) + 1n);
  return view.getFloat64(0);
};
const third = WideRational.parse("1/3", 64);
const x = third.nearestF64();
assert.ok(checkNearest(third, x));
assert.ok(!checkNearest(third, nextBits(x)));
assert.ok(!checkNearest(third, -x) && !checkNearest(third, NaN));
third.free();

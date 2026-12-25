import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { WideRational } = ground.wide;

// the bits of a float, as one whole number
const bitsOf = (x) => {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  return view.getBigUint64(0);
};
const third = WideRational.parse("-1/3", 64);
const bits = (rounding) => bitsOf(third.toF64(rounding, "refuse"));
assert.equal(bits("floor"), 0xbfd5_5555_5555_5556n);
assert.equal(bits("ceiling"), 0xbfd5_5555_5555_5555n);
assert.equal(bits("towards_zero"), bits("ceiling"));
// A direction is a word here, and one left out is "nearest_even".
assert.equal(third.toF64(), third.toF64("nearest_even"));
third.free();

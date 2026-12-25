import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { f64Of } = ground.wide;

// the bits of a float, as one whole number
const bitsOf = (x) => {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  return view.getBigUint64(0);
};
const r = new ground.num.Rational(1_252_281_126_245_216_946_637n, 9_938_239_455_012_149n);
assert.equal(bitsOf(f64Of(r, "nearest_even")), 0x40fe_c365_5a94_83fbn);
assert.equal(bitsOf(f64Of(r, "floor")), 0x40fe_c365_5a94_83fan);
// Rational's own float is within three units of the last place, here two away.
assert.equal(bitsOf(r.toNumber()), 0x40fe_c365_5a94_83fdn);
r.free();

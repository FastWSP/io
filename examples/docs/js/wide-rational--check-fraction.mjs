import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { WideInteger, WideRational, checkFraction } = ground.wide;

const w = (n) => new WideInteger(n, 64);
const claimed = WideRational.parse("-3/2", 64);
assert.ok(checkFraction(w(6), w(-4), claimed));
assert.ok(!checkFraction(w(6), w(4), claimed));
assert.throws(() => checkFraction(w(6), w(0), claimed));
claimed.free();

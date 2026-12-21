import assert from "node:assert/strict";
import { ground, know, make } from "@fastwsp/fastwsp";
const { Rational } = ground.num;
const { interval, linear } = know.bound;
const { xor } = make.build;

const unitBox = [[0, 1], [0, 1]];
const [lo, hi] = linear(xor(), unitBox)[0].map(Rational.parse);
const [wideLo, wideHi] = interval(xor(), unitBox)[0].map(Rational.parse);
const le = (a, b) => a.compare(b) <= 0, r = (n) => new Rational(n, 1);
// Inside the interval bounds, and still around xor's true range [0, 1].
assert.ok(le(wideLo, lo) && le(lo, r(0)) && le(r(1), hi) && le(hi, wideHi));
assert.ok(!(lo.equals(wideLo) && hi.equals(wideHi)));

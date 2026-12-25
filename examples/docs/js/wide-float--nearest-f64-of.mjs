import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rational } = ground.num;
const { nearestF64Of } = ground.wide;

const [tenth, least] = [new Rational(1, 10), new Rational(-(2n ** 127n), 1)];
assert.equal(nearestF64Of(tenth), 0.1);
assert.equal(nearestF64Of(least), -(2 ** 127));
for (const value of [tenth, least]) value.free();

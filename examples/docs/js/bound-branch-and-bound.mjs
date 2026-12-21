import assert from "node:assert/strict";
import { ground, know, make } from "@fastwsp/fastwsp";
const { Rational } = ground.num;
const { complete } = know.bound;
const { xor } = make.build;

const unitBox = [[0, 1], [0, 1]];
// The exact maximum of y, with a point where it is reached.
const top = complete(xor(), unitBox, [[1], 0], 100);
assert.equal(top.bound, "1");
assert.equal(String(Rational.parse(top.x[0]).add(Rational.parse(top.x[1]))), "1");
// The maximum of −y is 0, so y is never negative on the box.
assert.equal(complete(xor(), unitBox, [[-1], 0], 100).bound, "0");

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const { Interval, Rational } = ground.num;
const third = new Rational(1, 3);
assert.ok(Interval.of(third).contains(third));
const near = Interval.around(third, new Rational(1, 100));
assert.ok(near.contains(new Rational(33, 100)));
assert.ok(!near.contains(new Rational(1, 2)));
assert.throws(() => new Interval(1.0, 0.0));

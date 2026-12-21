import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";

const { Rational } = ground.num;
const a = new Rational(6, -4);
assert.deepEqual([a.numerator, a.denominator], ["-3", "2"]);
assert.ok(a.equals(Rational.parse("-3/2")));
const tenth = new Rational(1, 10);
assert.ok(tenth.add(tenth).add(tenth).equals(new Rational(3, 10)));
assert.throws(() => new Rational(1, 0), { name: "OutsideDomain" });

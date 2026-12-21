import assert from "node:assert/strict";
import { ground, measure } from "@fastwsp/fastwsp";
const { Rational } = ground.num;
const { selectionGain } = measure.stat;

// The best of 10 candidates, each right half the time, on 50 items: 200 trials.
const [gain, bound] = selectionGain(10, "1/2", 50, 200, 1);
// Choosing the largest score gains on paper what no candidate has.
assert.ok(Rational.parse(gain).compare(new Rational(0, 1)) > 0);
assert.ok(bound > 0);
assert.equal(selectionGain(1, "1/2", 50, 200, 1)[1], 0);

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { logLikelihood } = ground.lex;

// 30 of 100 against 10 of 100.
const found = logLikelihood(30, 100, 10, 100);
const ratio = found.ratio;
assert.ok(12.97 < ratio.lo && ratio.hi < 12.98 && ratio.hi - ratio.lo < 1e-11);
assert.equal(found.ordering, 1);
// Above 7.88, the 99.5% point of χ² with one degree of freedom, and proved so.
assert.equal(found.reaches("788/100"), true);
// Equal proportions: exactly 0.
assert.equal(logLikelihood(3, 10, 30, 100).ratio.hi, 0);

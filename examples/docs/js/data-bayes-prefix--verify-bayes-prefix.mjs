import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { NaiveBayesFold, BayesPrefix, bayesPrefix, verifyBayesPrefix } = make.data;

const fold = new NaiveBayesFold(3, 2);
fold.add([0, 0, 1], 0);
fold.add([2, 2, 1], 1);
const p = bayesPrefix(fold, [0, 0, 0, 0], 19, 16);
assert.deepEqual(verifyBayesPrefix(fold, [0, 0, 0, 0], p), []);
// The same value claiming one word fewer is refused with a reason.
const forged = new BayesPrefix(p.odds, 16, p.bar, 4, 2, 2, 0, 1,
  p.leaderScore, p.runnerUpScore);
assert.ok(verifyBayesPrefix(fold, [0, 0, 0, 0], forged).length > 0);
for (const value of [p, forged, fold]) value.free();

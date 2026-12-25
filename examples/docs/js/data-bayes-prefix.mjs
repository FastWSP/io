import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { NaiveBayesFold, bayesPrefix, verifyBayesPrefix } = make.data;

// 4 terms, 2 classes: class 0 holds term 0 three times, class 1 term 2.
const fold = new NaiveBayesFold(4, 2);
fold.add([0, 0, 0, 1], 0);
fold.add([2, 2, 2, 3], 1);
const p = bayesPrefix(fold, [0, 0, 0, 0], 8, 16);
assert.equal(p.words, 2); // two words prove class 0 past odds of 8
assert.deepEqual([p.leader, p.runnerUp], [0, 1]);
assert.ok(BigInt(p.provedLead) >= BigInt(p.bar));
assert.deepEqual(verifyBayesPrefix(fold, [0, 0, 0, 0], p), []);
for (const value of [p, fold]) value.free();

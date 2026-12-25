import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { NaiveBayesFold, bayesPrefix } = make.data;

const fold = new NaiveBayesFold(3, 2);
fold.add([0, 0, 1], 0);
fold.add([2, 2, 1], 1);
const p = bayesPrefix(fold, [0, 0, 0, 0], 19, 16);
assert.equal(p.words, 3);
// No prefix of a document of term 1 alone leads, at any odds.
const none = bayesPrefix(fold, [1, 1, 1, 1], 1, 16);
assert.equal(none.words, undefined);
for (const value of [p, none, fold]) value.free();

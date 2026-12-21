import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";

const { NaiveBayesFold } = make.data;
// 3 terms, 2 classes; a document is its list of term indices.
const a = new NaiveBayesFold(3, 2);
a.add([0, 0, 1], 0);
const b = new NaiveBayesFold(3, 2);
b.add([2, 2, 1], 1);
a.merge(b);
assert.equal(a.count(0, 0), 2);
assert.deepEqual(a.documents, [1, 1]);
const scores = a.scores([0, 0], 16).map(BigInt);
assert.ok(scores[0] > scores[1]);

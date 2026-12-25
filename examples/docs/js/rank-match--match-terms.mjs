import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Collection, matchTerms } = measure.rank;

const docs = [[0, 1, 1], [1, 2], [2, 2, 3]];
const c = new Collection();
for (const d of docs) c.add(d);
const [k1, b] = ["6/5", "3/4"];
// Term 1 is in two of the three documents: BM25 takes 29,162 away for it, the match nothing.
assert.equal(c.bm25([3, 1, 0], docs[0], k1, b, 16), "-8277");
assert.deepEqual(matchTerms(c, [3, 1, 0], docs[0], k1, b, 16), [[0, "20885"]]);
assert.deepEqual(matchTerms(c, [1], docs[0], k1, b, 16), []);
c.free();

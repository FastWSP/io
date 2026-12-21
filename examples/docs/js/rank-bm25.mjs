import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Collection } = measure.rank;

// Documents as term indices.
const docs = [[0, 1, 1], [1, 2], [2, 2, 3]];
const c = new Collection();
for (const d of docs) {
  c.add(d);
}
assert.deepEqual([c.documents, c.length, c.containing(2)], [3, 8, 2]);
// k1 = 6/5, b = 3/4, at 2^16; the two best for the query [0].
const top = c.rank([0], docs, "6/5", "3/4", 16, 2);
assert.equal(top[0][0], 0); // only document 0 holds term 0
assert.ok(BigInt(top[0][1]) > 0n && BigInt(top[1][1]) === 0n); // scores are whole numbers, as text

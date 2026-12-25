import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { Collection, collectionBytes, collectionDigest, collectionRead } = measure.rank;

const docs = [[0, 1, 1], [1, 2], [2, 2, 3]];
const whole = new Collection();
for (const d of docs) whole.add(d);
assert.equal(
  new TextDecoder().decode(collectionBytes(whole)),
  "record 10\ncollection\ndocuments 1\n3\nlength 1\n8\n" +
    "term 3\n0 1\nterm 3\n1 2\nterm 3\n2 2\nterm 3\n3 1\n",
);
// Begun here, written, read elsewhere and gone on with: the same collection.
const begun = new Collection();
begun.add(docs[0]);
const carried = collectionRead(collectionBytes(begun));
carried.add(docs[1]);
carried.add(docs[2]);
assert.ok(carried.equals(whole));
assert.equal(collectionDigest(carried), collectionDigest(whole));

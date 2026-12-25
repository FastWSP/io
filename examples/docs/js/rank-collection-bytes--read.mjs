import assert from "node:assert/strict";
import { measure } from "@fastwsp/fastwsp";
const { collectionRead } = measure.rank;

const utf8 = new TextEncoder();
const bytes = utf8.encode(
  "record 10\ncollection\ndocuments 1\n3\nlength 1\n8\nterm 3\n0 1\nterm 3\n1 2\n",
);
const c = collectionRead(bytes);
assert.deepEqual([c.documents, c.length, c.containing(1)], [3, 8, 2]);
// Four documents of three cannot hold a term: refused.
const forged = utf8.encode(
  "record 10\ncollection\ndocuments 1\n3\nlength 1\n8\nterm 3\n0 4\n",
);
assert.throws(() => collectionRead(forged));

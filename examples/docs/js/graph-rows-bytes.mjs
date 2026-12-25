import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Rows, rowsRead, rowsRecord } = ground.graph;

const rows = new Rows(3, [0, 0, 1], [1, 2, 0], [2, 1, 5]);
const record = rowsRecord(rows);
assert.equal(
  new TextDecoder().decode(record),
  "record 4\nrows\nnodes 1\n3\nrow 7\n1 2 2 1\nrow 3\n0 5\nrow 0\n\n",
);
assert.ok(rowsRead(record).equals(rows));

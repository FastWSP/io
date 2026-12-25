import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { rowsRead } = ground.graph;

const utf8 = new TextEncoder();
const rows = rowsRead(utf8.encode("record 4\nrows\nnodes 1\n2\nrow 3\n1 7\nrow 0\n\n"));
assert.deepEqual([rows.nodes, rows.edges, rows.total(0)], [2, 1, "7"]);
// A record that names more nodes than it holds rows is refused before anything is built.
assert.throws(() => rowsRead(utf8.encode("record 4\nrows\nnodes 10\n4294967295\n")));

import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Names } = ground.scan;

const bytes = (text) => new TextEncoder().encode(text);
const table = new Names(["he", "she", "his", "hers"].map(bytes), 100);
assert.deepEqual([table.len(), table.nodes()], [4, 10]);
assert.equal(table.number(bytes("hers")), 1);
assert.deepEqual(table.name(3), bytes("she"));
assert.equal(table.longestPrefix(bytes("hers and his")), 1);

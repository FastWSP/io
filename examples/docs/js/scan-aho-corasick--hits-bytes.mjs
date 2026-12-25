import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { hitsBytes } = ground.scan;

const bytes = hitsBytes([{ start: 1, end: 4, pattern: 3 }]);
assert.equal(bytes.length, 8 + 24);
assert.equal(new TextDecoder().decode(bytes.slice(0, 8)), "hits 1 \n");
assert.deepEqual(bytes.slice(8, 16), new Uint8Array([1, 0, 0, 0, 0, 0, 0, 0]));

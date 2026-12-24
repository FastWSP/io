import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { cover, Span } = ground.span;

const tiling = cover(8, [new Span(2, 6, 7)]);
const run = tiling.run(1);
assert.ok(run !== undefined, "the second of three runs");
assert.deepEqual([run.start, run.end, run.labels], [2, 6, [7]]);

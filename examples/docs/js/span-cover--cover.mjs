import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { cover, Cover, Span } = ground.span;

const spans = [new Span(2, 6, 7), new Span(4, 9, 3), new Span(6, 9, 7)];
const tiling = cover(12, spans);
const runs = tiling.runs().map((r) => [r.start, r.end, [...r.labels]]);
// The two intervals labelled 7 meet at 6, and positions 4 to 8 carry {3, 7} throughout.
assert.deepEqual(runs, [[0, 2, []], [2, 4, [7]], [4, 9, [3, 7]], [9, 12, []]]);
assert.deepEqual([tiling.length, tiling.count], [12, 4]);
assert.deepEqual(Cover.read(tiling.bytes()).bytes(), tiling.bytes());

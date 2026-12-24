import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { nest, Span } = ground.span;

const spans = [new Span(0, 10, 1), new Span(2, 5, 2), new Span(2, 5, 3), new Span(12, 14, 1)];
const nesting = nest(spans);
const forest = nesting.forest;
// Interval 2 equals interval 1 and was given later, so it is the inner.
assert.deepEqual([0, 1, 2, 3].map((i) => forest.parent(i)), [undefined, 0, 1, undefined]);
assert.deepEqual([0, 1, 2, 3].map((i) => forest.depth(i)), [0, 1, 2, 0]);
assert.deepEqual([forest.chain(4), forest.innermost(4)], [[0, 1, 2], 2]);
assert.deepEqual([forest.chain(11), forest.innermost(11)], [[], undefined]);
const span = forest.span(3);
assert.deepEqual(
  [forest.length, forest.length === 0, [span.start, span.end, span.label]],
  [4, false, [spans[3].start, spans[3].end, spans[3].label]],
);

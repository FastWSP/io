import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { nest, checkNesting, Span } = ground.span;

const spans = [new Span(0, 10, 1), new Span(2, 5, 2)];
const nesting = nest(spans);
assert.ok(checkNesting(spans, nesting));
// The same forest is not the forest of other intervals.
assert.ok(!checkNesting([new Span(0, 10, 1), new Span(2, 6, 2)], nesting));

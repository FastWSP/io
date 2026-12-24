import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { nest, Nesting, Span } = ground.span;

const nested = nest([new Span(0, 10, 1), new Span(2, 5, 2)]);
assert.equal(nested.forest.parent(1), 0);
const crossed = nest([new Span(0, 5, 1), new Span(3, 8, 2)]);
assert.deepEqual(crossed.crossing, [0, 1]);
assert.deepEqual(Nesting.read(crossed.bytes()).bytes(), crossed.bytes());

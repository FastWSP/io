import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Span } = ground.span;

const span = new Span(2, 6, 7);
assert.deepEqual([span.start, span.end, span.label], [2, 6, 7]);
const empty = new Span(3, 3, 0);
assert.ok(span.start !== span.end && empty.start === empty.end);
assert.throws(() => new Span(5, 4, 0)); // it would end before it starts

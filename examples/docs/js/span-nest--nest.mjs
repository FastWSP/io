import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { nest, checkNesting, Span } = ground.span;

const touching = [new Span(0, 5, 0), new Span(5, 8, 0)];
const nesting = nest(touching);
const f = nesting.forest;
assert.ok(f !== undefined && f.parent(0) === undefined && f.parent(1) === undefined);
assert.ok(checkNesting(touching, nesting));
const crossing = [new Span(0, 4, 0), new Span(2, 6, 0), new Span(5, 9, 0), new Span(1, 3, 0)];
assert.deepEqual(nest(crossing).crossing, [3, 1]);
const empty = new Span(3, 3, 0);
assert.throws(() => nest([empty])); // an empty interval

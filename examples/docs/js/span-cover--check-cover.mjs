import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { cover, checkCover, Span } = ground.span;

const spans = [new Span(2, 6, 7), new Span(4, 9, 3)];
const trueOne = cover(12, spans);
assert.ok(checkCover(12, spans, trueOne));
// The cover of other intervals, or of another length, is refused.
assert.ok(!checkCover(12, spans.slice(0, 1), trueOne));
assert.ok(!checkCover(13, spans, trueOne));

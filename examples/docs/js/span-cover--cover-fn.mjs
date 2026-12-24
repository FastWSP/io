import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { cover, checkCover, Span } = ground.span;

const spans = [new Span(0, 2, 1), new Span(2, 4, 1)];
const one = cover(4, spans); // the same label on both sides of 2: one run
assert.deepEqual([one.count, [...one.run(0).labels]], [1, [1]]);
assert.ok(checkCover(4, spans, one));
assert.equal(cover(5, []).count, 1); // one gap, the whole
const past = new Span(0, 4, 0);
assert.throws(() => cover(3, [past])); // it ends past the sequence

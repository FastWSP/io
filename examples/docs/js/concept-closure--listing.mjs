import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { Listing } = make.concept;

const l = new Listing(2, undefined, [[], [0, 1]]);
assert.ok(l.ended && l.whole);
assert.equal(l.text(), "concept-listing\nattributes 2\nafter start\nintent none\nintent 0 1\n");
// {1} comes before {0}: the smallest attribute they differ in is 0, which {0} holds.
assert.throws(() => new Listing(2, undefined, [[0], [1]]), { name: "OutsideDomain" });
l.free();

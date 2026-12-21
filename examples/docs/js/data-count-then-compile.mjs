import assert from "node:assert/strict";
import { ground, make } from "@fastwsp/fastwsp";

const { decide } = ground.net;
const fold = new make.data.ObservedFold([[0, 1]], ["no", "yes"], "all");
fold.add([1], 1, "aim");
fold.add([1], 1, "aim");
fold.add([1], 0, "aim");
fold.add([0], 0, "aim");
const lookup = fold.result();
// The commonest class at each input, compiled; 3 of the 4 labels can be met.
assert.equal(decide(lookup.reference, [1]), 1);
assert.equal(decide(lookup.reference, [0]), 0);
assert.equal(String(lookup.ceiling), "3/4");

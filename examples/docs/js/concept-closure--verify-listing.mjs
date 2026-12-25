import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { Context, Listing, concepts, verifyListing } = make.concept;

const c = new Context(3, [[0], [1], [2]]);
const all = concepts(c, undefined, 10);
assert.deepEqual(verifyListing(c, all), []);
// {1} is closed, but {2} comes between it and the empty set.
const short = new Listing(3, undefined, [[], [1]]);
assert.ok(verifyListing(c, short).length > 0);
for (const v of [c, all, short]) v.free();

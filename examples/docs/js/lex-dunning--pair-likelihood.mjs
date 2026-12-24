import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { pairLikelihood } = ground.lex;

// Of 1,000 tokens, 20 are "new" and 12 are "york"; "york" follows "new" 9 times.
const found = pairLikelihood(9, 20, 12, 1000);
assert.deepEqual(found.counts, [9, 20, 3, 980]);
assert.equal(found.ordering, 1);
assert.ok(found.ratio.lo > 60);

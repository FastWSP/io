import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { Basis, Context, concepts, implications, verifyBasis } = make.concept;

const c = new Context(3, [[0], [0, 1], [0, 1, 2]]);
const all = concepts(c, undefined, 2 ** 16);
const base = implications(c, 100);
assert.deepEqual(verifyBasis(c, all, base), []);
// Without its first rule the list no longer gives attribute 0 from nothing.
const short = new Basis(3, [[[0, 2], [1]]]);
assert.ok(verifyBasis(c, all, short).length > 0);
for (const v of [c, all, base, short]) v.free();

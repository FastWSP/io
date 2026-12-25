import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { Context, nextIntent } = make.concept;

const c = new Context(3, [[0], [0, 1], [0, 1, 2]]);
const first = nextIntent(c, undefined);
assert.deepEqual(first, [0]); // every object has attribute 0
assert.deepEqual(nextIntent(c, first), [0, 1]);
assert.equal(nextIntent(c, [0, 1, 2]), undefined);
c.free();

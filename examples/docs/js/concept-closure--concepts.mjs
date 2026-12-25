import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { Context, concepts } = make.concept;

const c = new Context(3, [[0], [1], [2]]);
const all = concepts(c, undefined, 10);
assert.ok(all.whole);
assert.deepEqual(all.intents, [[], [2], [1], [0], [0, 1, 2]]);
// Two, then the rest from where they stopped: the same sets.
const two = concepts(c, undefined, 2);
const rest = concepts(c, two.last, 10);
assert.deepEqual([...two.intents, ...rest.intents], all.intents);
for (const v of [c, all, two, rest]) v.free();

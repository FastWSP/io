import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { Context, implications } = make.concept;

// A chain: every object has 0, and whoever has 2 has 1.
const c = new Context(3, [[0], [0, 1], [0, 1, 2]]);
const base = implications(c, 100);
assert.deepEqual(base.rules, [[[], [0]], [[0, 2], [1]]]);
assert.deepEqual(base.closure([2]), [0, 1, 2]);
const text = "concept-basis\nattributes 3\npremise none\ngives 0\npremise 0 2\ngives 1\n";
assert.equal(base.text(), text);
for (const v of [c, base]) v.free();

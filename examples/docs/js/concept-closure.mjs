import assert from "node:assert/strict";
import { make } from "@fastwsp/fastwsp";
const { Context } = make.concept;

const c = new Context(3, [[0, 1], [1, 2]]);
assert.deepEqual([c.objects, c.attributes], [2, 3]);
// Attribute 1 is had by both objects, and they share nothing else.
assert.deepEqual(c.extent([1]), [0, 1]);
assert.deepEqual(c.closure([1]), [1]);
// The group of attribute 0 is object 0, which has 0 and 1.
assert.deepEqual(c.closure([0]), [0, 1]);
assert.equal(c.text(), "concept-context\nobjects 2\nattributes 3\nrow 0 1\nrow 1 2\n");
c.free();

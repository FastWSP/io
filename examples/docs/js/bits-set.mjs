import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { Bits } = ground.bits;

// Ten candidates; those with one value of an attribute, and those still in play.
const red = new Bits(10, [0, 2, 3, 7]);
const left = new Bits(10, [2, 3, 4, 5, 7, 9]);
assert.equal(left.intersectionCount(red), 3); // 2, 3 and 7, counted without building the set
assert.deepEqual([...left.intersection(red).members], [2, 3, 7]);
assert.equal(left.difference(red).count, 3); // 4, 5 and 9
assert.equal(left.union(red).count, 7);
// A step that narrows the candidates in place, allocating nothing.
const alive = left.copy();
alive.intersectWith(red);
assert.ok(alive.equals(left.intersection(red)));
assert.throws(() => new Bits(10, [10])); // 10 is not below 10

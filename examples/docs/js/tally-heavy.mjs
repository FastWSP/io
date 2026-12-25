import assert from "node:assert/strict";
import { ground } from "@fastwsp/fastwsp";
const { HeavyFold, checkHeavy } = ground.tally;

const tokens = ["a", "b", "a", "c", "a", "b", "d"];
const fold = new HeavyFold(2);
fold.push(tokens);
assert.deepEqual(fold.items(), [["a", 1]]);
assert.deepEqual([fold.seen(), fold.kept(), fold.slack()], [7, 1, 2]);
assert.deepEqual([fold.floor("a"), fold.ceiling("a")], [1, 3]); // a was taken 3 times
assert.deepEqual([fold.floor("b"), fold.ceiling("b")], [0, 2]); // b twice
assert.ok(checkHeavy(tokens, fold));

// Two parts merged keep the bound, though not always the bytes of the whole.
const left = new HeavyFold(2);
left.push(tokens.slice(0, 3));
const right = new HeavyFold(2);
right.push(tokens.slice(3));
left.merge(right);
assert.ok(checkHeavy(tokens, left));
for (const part of [fold, left, right]) part.free();

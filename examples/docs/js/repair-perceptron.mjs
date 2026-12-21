import assert from "node:assert/strict";
import { ground, search } from "@fastwsp/fastwsp";
const { decide } = ground.net;
const { parse } = ground.text;
const { perceptron } = search.repair;

// AND of two bits, from a network of zeros: one linear layer, two classes.
const start = parse("arch 2-2 linear");
const points = [[[0, 0], 0], [[0, 1], 0], [[1, 0], 0], [[1, 1], 1]];
const learned = perceptron(start, points, 20);
assert.ok(learned.converged);
for (const [x, y] of points) {
  assert.equal(decide(learned.network, x), y);
}
assert.ok(learned.mistakes.length > 0);

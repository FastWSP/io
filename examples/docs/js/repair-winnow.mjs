import assert from "node:assert/strict";
import { ground, search } from "@fastwsp/fastwsp";
const { decide } = ground.net;
const { winnow } = search.repair;

// The target x0 ∨ x2 over every point of {0, 1}³.
const points = Array.from({ length: 8 }, (_, k) => {
  const x = [k >> 2 & 1, k >> 1 & 1, k & 1];
  const y = Number((k >> 2 & 1) === 1 || (k & 1) === 1);
  return [x, y];
});
const learned = winnow(points, 2, 2, "eliminate", 10);
assert.ok(learned.converged);
// Theorem 7's bound, αk(log_α θ + 1) + n/θ = 2·2·2 + 3/2.
assert.ok(learned.mistakes.length <= 9);
for (const [x, y] of points) {
  assert.equal(decide(learned.network, x), y);
}

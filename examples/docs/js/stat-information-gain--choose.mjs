import assert from "node:assert/strict";
import { ground, measure } from "@fastwsp/fastwsp";
const { Bits } = ground.bits;
const { choose, splitGain, ChoiceFold } = measure.stat;

// Eight candidates in play, and three yes-or-no questions, each the set it answers yes for.
const alive = Bits.full(8);
const questions = [
  new Bits(8, [0, 1, 2, 3]), // halves them
  new Bits(8, [0, 2, 4, 6]), // halves them another way
  new Bits(8, [7]),          // singles one out
];
// Each candidate is its own class, so a question's gain is its split's: yes against no.
const gains = [];
for (const q of questions) {
  const yes = alive.intersectionCount(q);
  gains.push(splitGain([yes, alive.count - yes]));
}
// The two halvings tell one bit each, exactly: the tie is given whole, for the caller to settle.
const choice = choose(gains);
assert.deepEqual([...choice.best], [0, 1]);
// The same choice one gain at a time, each let go once added: the fold holds the best alone.
const fold = new ChoiceFold();
for (const g of gains) {
  fold.add(g);
}
assert.ok(fold.choice.equals(choice));
// Once the first halving is answered "yes", it tells nothing more, and is never chosen.
const narrowed = alive.intersection(questions[0]);
const again = narrowed.intersectionCount(questions[0]);
assert.equal(choose([splitGain([again, narrowed.count - again])]), undefined);

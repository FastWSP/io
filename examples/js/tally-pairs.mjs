import { ground } from "@fastwsp/fastwsp";
const { PairFold, checkPairs } = ground.tally;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// a bakery's till roll for one morning, each item as it was rung up, in four baskets
const baskets = [
  ["bread", "butter", "jam"],
  ["bread", "milk"],
  ["milk", "bread", "butter"],
  ["jam", "bread", "butter", "milk"],
];
console.log(`the roll: ${baskets.map((basket) => basket.join(" ")).join(" | ")}`);

// two items pair when the second is rung up at most 2 places after the first; a cut where
// a basket ends, so that no pair runs from one customer's basket to the next
const fold = (parts, budget) => {
  const f = new PairFold(2, budget);
  parts.forEach((part, i) => {
    if (i) f.cut();
    f.push(part);
  });
  return f;
};
const day = fold(baskets, 100);
const ones = day.ones().map(([item, n]) => `${item} ${n}`).join(", ");
console.log(`${day.tokens()} items, ${day.cuts()} cuts: ${ones}`);
const often = day.pairs().filter(([, , n]) => n > 1);
const said = often.map(([first, second, n]) => `${first} then ${second} ${n}`).join(", ");
console.log(`paired more than once: ${said}`);
// a pair is in the order the items were rung up
console.log(`butter then bread: ${day.pair("butter", "bread")}`);

// uncut, each item pairs with the 2 before it, the first two with fewer
const roll = new PairFold(2, 100);
roll.push(baskets.flat());
const total = (f) => f.pairs().reduce((all, [, , n]) => all + n, 0);
console.log(`pairs in all: ${total(day)} in the baskets, ${total(roll)} on the roll uncut`);
console.log(`  butter then bread uncut: ${roll.pair("butter", "bread")}`);

// two tills, the first two baskets at one and the last two at the other: folded apart and
// merged with a cut between, they are the morning's fold, to the byte
const first = fold(baskets.slice(0, 2), 100);
const second = fold(baskets.slice(2), 100);
first.cut();
first.merge(second);
const same = first.digest() === day.digest();
console.log(`two tills merged, a cut between, the same fold: ${same}`);
// merged with no cut, milk ends one basket and begins the next, and pairs with itself
const joined = fold(baskets.slice(0, 2), 100);
joined.merge(second);
console.log(`merged with no cut: milk then milk ${joined.pair("milk", "milk")}`);

// the budget counts distinct items and distinct pairs; at 12, the fourth basket would make
// 13, and is refused whole, the fold left as it was; the words are the refusal's own,
// which speak of evaluations, and the number it carries is the budget
const small = fold(baskets.slice(0, 3), 12);
small.cut();
console.log(`a budget of 12: ${refusal(() => small.push(baskets[3]))}`);
console.log(`  the fold as it was: ${small.tokens()} items, ${small.entries()} entries`);

// its bytes are ledger fields, and the budget is not among them: read takes one of its
// own, and checks the bytes' form, not their truth
const data = day.bytes();
const read = PairFold.read(data, 100);
const digest = day.digest();
console.log(`${data.length} bytes, digest ${digest.slice(0, 16)}`);
console.log(`  read back the same: ${read.digest() === digest}`);
console.log(`  read with a budget of 12: ${refusal(() => PairFold.read(data, 12))}`);

// the checker counts the roll again from its marks, each an item or a cut, and compares
const marksOf = (parts) => parts.flatMap((part, i) => (i ? [null, ...part] : part));
const marks = marksOf(baskets);
console.log(`checked against the roll: ${checkPairs(marks, 2, day)}`);
console.log(`  at a reach of 3: ${checkPairs(marks, 3, day)}`);
// the last two baskets rung up as one
const three = marksOf([...baskets.slice(0, 2), baskets.slice(2).flat()]);
console.log(`  the last two baskets as one: ${checkPairs(three, 2, day)}`);
for (const value of [day, roll, first, second, joined, small, read]) value.free();

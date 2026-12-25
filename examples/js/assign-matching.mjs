import { ground } from "@fastwsp/fastwsp";
const { Matching, matching, verifyMatching } = ground.assign;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// what a checker says: that it holds, or its first reason
const verdict = (reasons) => (reasons.length ? `fails: ${reasons[0]}` : "holds");

// the church fête: four helpers, four stalls, and who can run which: the baker cakes or
// books, the teacher books or teas, the nurse teas or the raffle, and the vicar only cakes
const helpers = ["the baker", "the teacher", "the nurse", "the vicar"];
const stalls = ["the cakes", "the books", "the teas", "the raffle"];
const can = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 0]];
// a pairing as its pairs, each helper at a stall
const told = (m) => m.pairs.map(([a, b]) => `${helpers[a]} at ${stalls[b]}`).join(", ");
const fete = matching(4, 4, can);
console.log(`the fête, ${fete.size} pairs: ${told(fete)}`);
// the cover: as many helpers and stalls as pairs, and every pair of the relation has an
// end in it, so no pairing has more
const cover = fete.coverLeft.map((a) => helpers[a]).join(", ");
const size = `${fete.bytes().length} bytes, digest ${fete.digest().slice(0, 16)}`;
console.log(`  the cover: ${cover}; ${size}`);

// the next fête: three helpers, and the teacher and the nurse can run only cakes
const few = [[0, 0], [0, 1], [1, 0], [2, 0]];
const later = matching(3, 3, few);
const by = `${helpers[later.coverLeft[0]]} and ${stalls[later.coverRight[0]]}`;
console.log(`the next fête, ${later.size} pairs: ${told(later)}`);
console.log(`  the cover: ${by}, so no third pair can be made`);
// the same pairs in another order, one of them twice: the same relation, the same bytes
const again = matching(3, 3, [[2, 0], [1, 0], [0, 1], [0, 0], [0, 1]]);
const same = again.digest() === later.digest();
console.log(`  given otherwise, the same digest: ${same}`);

// the checker reads the pairs and the answer alone, and finds a cover that misses a pair
// and a pair that is not in the relation
const check = (m) => verdict(verifyMatching(3, 3, few, m));
console.log(`  the next fête checked: ${check(later)}`);
console.log(`  the baker alone as cover: ${check(new Matching(3, 3, later.pairs, [0], []))}`);
const teas = new Matching(3, 3, [[0, 1], [1, 2]], [0], [0]);
console.log(`  the teacher said to run teas: ${check(teas)}`);

// refused: a fifth stall, more helpers than a side may hold, and pairs out of order
console.log(`a fifth stall: ${refusal(() => matching(4, 4, [...can, [0, 4]]))}`);
console.log(`2^20 + 1 helpers: ${refusal(() => matching(2 ** 20 + 1, 4, []))}`);
const back = [[1, 0], [0, 1]];
console.log(`out of order: ${refusal(() => new Matching(2, 2, back, [0, 1], []))}`);

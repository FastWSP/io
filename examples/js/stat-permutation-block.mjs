import { measure } from "@fastwsp/fastwsp";
const { BlockTest, blockTest, verifyBlockTest } = measure.stat;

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

// six pairs of beds at the allotments: in each pair a coin gave one bed the new feed and
// the other the old, and each crop was weighed in kilograms, the new feed's bed first
const crops = [14, 11, 9, 8, 12, 12, 15, 10, 7, 8, 13, 9];
// the statistic is declared as data, a weight for each place: 1 for the new feed's bed and
// -1 for the old's, so it is the sum of the six differences; each pair is a block
const weights = crops.map((_, i) => (i % 2 ? -1 : 1));
const pairs = [2, 2, 2, 2, 2, 2];
const test = (values, tail, draws, seed) =>
  blockTest(values, weights, pairs, tail, draws, seed, "beds");
const told = (t) => `t ${t.observed}, ${t.extreme} of ${t.arrangements} others, p ${t.p}`;

// 2^6 - 1 = 63 other arrangements, fewer than the 100 draws allowed: each is judged
const upper = test(crops, "upper", 100, 1n);
console.log(`the new feed heavier: ${told(upper)}, exact: ${upper.exact}`);
// the lower tail, and both by magnitude about zero
for (const tail of ["lower", "both"]) {
  console.log(`${tail}: ${told(test(crops, tail, 100, 1n))}`);
}
// a richer pair, both its crops 5 kg heavier, changes nothing; nor does the seed of a
// test that judges every arrangement
const richer = crops.map((c, i) => (i < 2 ? c + 5 : c));
console.log(`the first pair 5 kg richer: ${told(test(richer, "upper", 100, 1n))}`);
console.log(`seed 9: the same p: ${test(crops, "upper", 100, 9n).p === upper.p}`);

// with 20 draws the arrangements are dealt from the seed, each on its own stream, and the
// value says it is not exact; its p is never 0
const drawn = test(crops, "upper", 20, 7n);
console.log(`20 drawn from seed 7: ${told(drawn)}, exact: ${drawn.exact}`);
// the answer is a value with its key: the blocks, the tail, the draws, the seed, the
// stream's name and the digest of the data
const key = `${drawn.tail}, ${drawn.draws} draws, seed ${drawn.seed}, stream ${drawn.name}`;
console.log(`  key: ${key}, data ${drawn.data.slice(0, 16)}`);
console.log(`  ${drawn.bytes().length} bytes, digest ${drawn.digest().slice(0, 16)}`);

// the checker replays a value from its key and the data alone, calling nothing of the test
console.log(`replayed: ${verdict(verifyBlockTest(crops, weights, drawn))}`);
console.log(`against the richer crops: ${verdict(verifyBlockTest(richer, weights, drawn))}`);
const forged = new BlockTest(
  pairs, "upper", 20, 7n, "beds", drawn.data, "13", drawn.extreme, drawn.arrangements,
  false, drawn.p,
);
console.log(`t said to be 13: ${verdict(verifyBlockTest(crops, weights, forged))}`);

// refused: five pairs for twelve beds, and a word that is no tail
const five = () => blockTest(crops, weights, [2, 2, 2, 2, 2], "upper", 100, 1n, "beds");
console.log(`five pairs: ${refusal(five)}`);
console.log(`"higher": ${refusal(() => test(crops, "higher", 100, 1n))}`);

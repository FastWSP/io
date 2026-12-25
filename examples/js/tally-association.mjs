import { ground } from "@fastwsp/fastwsp";
const { PairFold, Association, order, checkAssociation, checkEnclosure } = ground.tally;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// a logarithm's two ends as decimals that hold them, the lower rounded down and the upper
// up; every end here is above 0
const decimal = (text, up) => {
  const [p, q = 1n] = text.split("/").map(BigInt);
  const n = (p * 10000n + (up ? q - 1n : 0n)) / q;
  return `${n / 10000n}.${String(n % 10000n).padStart(4, "0")}`;
};
const ends = ([lo, hi]) => {
  const low = decimal(lo, false);
  return lo === hi ? `exactly ${low}` : `${low} to ${decimal(hi, true)}`;
};
const word = (o) => (o < 0 ? "below" : o > 0 ? "above" : "equal");

// the parish magazine's notices, a cut between each so that no pair runs from one to the
// next; a window of five words, as Church and Hanks set it, is a reach of 4 places
const notices = [
  "the jumble sale opens at ten in the village hall",
  "home made jam and home made cakes at the jumble sale",
  "bring your jumble to the hall before the sale on saturday",
].map((notice) => notice.split(" "));
const fold = new PairFold(4, 1000);
notices.forEach((notice, i) => {
  if (i) fold.cut();
  fold.push(notice);
});
const sale = Association.of(fold, "jumble", "sale");
const counts = `pair ${sale.pair()}, jumble ${sale.first()}, sale ${sale.second()}`;
console.log(`jumble then sale: ${counts}, ${sale.tokens()} words, reach ${sale.reach()}`);
// the ratio, pair times words over the product of the two counts, exact; its logarithm
// to base 2 between two ends, and over the reach, Church and Hanks's adjustment for the
// window
console.log(`  ratio ${sale.ratio()}, ${ends(sale.information())} bits`);
console.log(`  over the reach: ${ends(sale.adjusted())} bits`);
// above 3 bits or 2, decided by whole numbers alone, with no logarithm
console.log(`  above 3 bits: ${sale.exceeds(3)}, above 2 bits: ${sale.exceeds(2)}`);

// a ratio that is a power of two has its logarithm at one point
const home = Association.of(fold, "home", "made");
console.log(`home then made: ratio ${home.ratio()}, ${ends(home.information())} bits`);
// other counts with the same ratio are equal in the order; the order is exact
const jam = Association.of(fold, "made", "jam");
console.log(`made then jam: pair ${jam.pair()}, made ${jam.first()}, jam ${jam.second()}`);
console.log(`  ratio ${jam.ratio()}, ${word(order(jam, home))} to home then made`);
console.log(`jumble then sale is ${word(order(sale, home))} home then made`);
// the ratio is not symmetric: no sale is followed by jumble within the reach, so it has
// no logarithm, and it is below every association with a pair
const back = Association.of(fold, "sale", "jumble");
console.log(`sale then jumble: pair ${back.pair()}; ${refusal(() => back.information())}`);
console.log(`  ${word(order(back, sale))} jumble then sale`);

// the association as bytes and their digest, and read back from them
const size = `${sale.bytes().length} bytes, digest ${sale.digest().slice(0, 16)}`;
const read = Association.read(sale.bytes()).digest() === sale.digest();
console.log(`jumble then sale: ${size}; read back the same: ${read}`);
// the checker counts the notices again from their marks, each a word or a cut, and
// finds a pair said to be 3; the other, by a ladder of its own, confirms the true ends,
// and not those of home then made
const marks = notices.flatMap((notice, i) => (i ? [null, ...notice] : notice));
const forged = new Association(3, 3, 3, 32, 4);
console.log(`counted again: ${checkAssociation(marks, "jumble", "sale", sale)}`);
console.log(`  with a pair of 3: ${checkAssociation(marks, "jumble", "sale", forged)}`);
const [lo, hi] = sale.information(), [hlo, hhi] = home.information();
console.log(`the ends: ${checkEnclosure(sale, false, lo, hi)}`);
console.log(`  home then made's: ${checkEnclosure(sale, false, hlo, hhi)}`);

// refused: a word the notices never use, a reach of 0, and a pair past what the reach
// allows
console.log(`fete: ${refusal(() => Association.of(fold, "fete", "sale"))}`);
console.log(`reach 0: ${refusal(() => new Association(1, 1, 1, 32, 0))}`);
console.log(`a pair of 5: ${refusal(() => new Association(5, 1, 3, 32, 4))}`);

import { ground } from "@fastwsp/fastwsp";
const { Int16Vectors, Int8Vectors } = ground.vec;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// an exact number as a decimal to four places, rounded down, or up where asked
const decimal = (text, up = false) => {
  const [p, q = 1n] = text.split("/").map(BigInt);
  const n = (p * 10000n + (up ? q - 1n : 0n)) / q;
  return `${n / 10000n}.${String(n % 10000n).padStart(4, "0")}`;
};

// the bakery's three loaves, each its grams of flour and of salt: the baker's own, the
// school's and the tea room's; which is nearest the baker's in its share of salt?
const loaves = [1000, 4, 1000, 5, 1000, 2];
const names = ["the baker's", "the school's", "the tea room's"];
const wide = Int16Vectors.fromI64(2, loaves);
const narrow = Int8Vectors.fromI64(2, loaves);
names.forEach((name, i) => {
  const [m, e] = wide.scale(i);
  const codes = `int16 codes ${wide.row(i).join(" ")}, scale ${m}·2^${e}`;
  console.log(`${name}: ${codes}; int8 codes ${narrow.row(i).join(" ")}`);
});
// the cosine with the baker's loaf at 30 binary places: in 16 bits the school's is the
// nearer, as it truly is; in 8 bits its codes are the baker's, and its cosine is exactly 1
const told = (v) => v.cosines(0, v, 30).map((c, i) => `${names[i]} ${c}`).join(", ");
console.log("cosines with the baker's at 30 places");
console.log(`  in 16 bits: ${told(wide)}`);
console.log(`  in 8 bits: ${told(narrow)}`);

// the baker's and the school's: the similarity the codes give, exact, and how far it may
// lie from the true 1000020, rounded up; the 16-bit bound is at most the 8-bit one
const [sim, bound] = [wide.similarity(0, wide, 1), wide.bound(0, wide, 1)];
console.log(`similarity ${decimal(sim)}, within ${decimal(bound, true)}`);
const [sim8, bound8] = [narrow.similarity(0, narrow, 1), narrow.bound(0, narrow, 1)];
console.log(`  in 8 bits: ${decimal(sim8)}, within ${decimal(bound8, true)}`);

// the codes as bytes and their digest, read back, and the same loaves given as pairs
const size = `${wide.bytes().length} bytes, digest ${wide.digest().slice(0, 16)}`;
const back = Int16Vectors.read(wide.bytes()).digest() === wide.digest();
console.log(`the loaves: ${size}; read back the same: ${back}`);
const rows = [4, 5, 2].map((salt) => [[0, 1000], [1, salt]]);
const pairs = Int16Vectors.fromSparse(2, rows);
console.log(`  given as pairs, the same digest: ${pairs.digest() === wide.digest()}`);

// refused: a loaf missing its salt, a weight that is not finite, a loaf of three numbers
// set beside the baker's, and the cosine of a loaf of nothing
const three = Int16Vectors.fromI64(3, [1000, 4, 2]);
const empty = Int16Vectors.fromI64(2, [0, 0, 1000, 4]);
const five = [1000, 4, 1000, 5, 1000];
console.log(`five numbers: ${refusal(() => Int16Vectors.fromI64(2, five))}`);
console.log(`endless salt: ${refusal(() => Int16Vectors.fromF64(2, [1000, Infinity]))}`);
console.log(`three numbers: ${refusal(() => wide.codeDot(0, three, 0))}`);
console.log(`nothing: ${refusal(() => empty.cosine(0, empty, 1, 30))}`);

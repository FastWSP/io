import { ground } from "@fastwsp/fastwsp";
const { Block } = ground.block;

// many exact numbers in one array: a shape, one whole numerator a place, one denominator for all
const b = Block.fromI32([2, 3], new Int32Array([2, 4, 6, 8, 10, 12]), 4);
console.log(`shape (${b.shape.join(", ")}), ${b.length} values, ${b.kind}, over ${b.denominator}`); // 2/4 ... 12/4, kept in lowest terms
console.log("rows:", b.rows().map((r) => r.join(" ")).join(" | "));

// one canonical form: the same values give the same bytes and digest, however they were handed in
const same = Block.fromRationals([2, 3], ["1/2", 1, "3/2", 2, "5/2", 3]);
const wide = Block.fromI64([2, 3], new BigInt64Array([1n, 2n, 3n, 4n, 5n, 6n]), 2);
const eq = (x, y) => x.digest() === y.digest();
console.log("from fractions, the same block:", eq(same, b) ? "yes" : "no", "| from i64, held as", wide.kind);
const data = b.bytes();
console.log(`${data.length} bytes, digest ${b.digest().slice(0, 16)}..., read back the same:`, eq(Block.read(data), b) ? "yes" : "no");
try {
  Block.fromI32([2, 2], new Int32Array([1, 2, 3]), 1);
} catch (e) {
  console.log("a shape of 4 places for 3 numbers:", e.name, e.message);
}

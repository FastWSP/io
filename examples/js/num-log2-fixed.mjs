import { ground } from "@fastwsp/fastwsp";
const { Rational, log2Fixed } = ground.num;

// the binary logarithm in fixed point, by integers alone:
// r <= floor(log2(x) * 2^f) <= r + 1, on every platform
const f = 16;
for (const x of ["10", "8", "3/4", "1/1000", (2n ** 100n).toString()]) {
  const r = BigInt(log2Fixed(x, f));
  const exact = new Rational(r, 2n ** BigInt(f));
  const about = (Number(r) / 2 ** f).toFixed(6);
  console.log(`log2(${x}) at ${f} places: ${r}, that is ${exact} or about ${about}`);
  exact.free();
}
// a power of two comes out exactly, at any number of places up to 48
console.log("log2(1/8) at 48 places:", log2Fixed("1/8", 48), "=", String(-3n * 2n ** 48n));
for (const [x, places] of [["0", 16], ["5", 49]]) {
  try {
    log2Fixed(x, places);
  } catch (e) {
    console.log(`log2(${x}) at ${places} places:`, e.name, e.message);
  }
}

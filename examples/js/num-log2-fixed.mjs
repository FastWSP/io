import { ground } from "@fastwsp/fastwsp";
const { log2Fixed } = ground.num;

// the binary logarithm in fixed point, by integers alone: r <= floor(log2(x) * 2^f) <= r + 1, on every platform
const f = 16;
const reduce = (n, d) => { const g = (a, b) => (b ? g(b, a % b) : a); const k = g(n < 0n ? -n : n, d); return d / k === 1n ? `${n / k}` : `${n / k}/${d / k}`; };
for (const x of ["10", "8", "3/4", "1/1000", (2n ** 100n).toString()]) {
  const r = BigInt(log2Fixed(x, f));
  console.log(`log2(${x}) at ${f} places: ${r}, that is ${reduce(r, 2n ** BigInt(f))} or about ${(Number(r) / 2 ** f).toFixed(6)}`);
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

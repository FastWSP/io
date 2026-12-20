import { ground } from "@fastwsp/fastwsp";
const { cosFixed } = ground.num;

// a cosine in fixed point from whole numbers, by the integer square root: floor(|cos| * 2^f) with the dot's sign
const [a, b] = [[3, 4, 0], [4, 3, 12]];
const dot = a.reduce((s, x, i) => s + x * b[i], 0);
const [na, nb] = [a.reduce((s, x) => s + x * x, 0), b.reduce((s, y) => s + y * y, 0)];
const reduce = (n, d) => { const g = (x, y) => (y ? g(y, x % y) : x); const k = g(n < 0n ? -n : n, d); return d / k === 1n ? `${n / k}` : `${n / k}/${d / k}`; };
for (const f of [8, 16, 62]) {
  const c = cosFixed(dot, na, nb, f);
  console.log(`cos at ${f} places: ${c}, that is ${reduce(BigInt(c), 2n ** BigInt(f))}`);
}
console.log("the real cosine is 24/65 =", (24 / 65).toFixed(12));
console.log("pointing apart:", cosFixed(-dot, na, nb, 16));
for (const args of [[0, 0, 25, 16], [30, 25, 25, 16]]) {
  try {
    cosFixed(...args);
  } catch (e) {
    console.log(`dot ${args[0]}, norms ${args[1]} and ${args[2]}:`, e.name, e.message);
  }
}

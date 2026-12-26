import { measure } from "@fastwsp/fastwsp";
const { width, depth } = measure.stat;

// two exact fractions compared without rounding
const parts = (q) => {
  const [a, b = "1"] = q.split("/");
  return [BigInt(a), BigInt(b)];
};
const compare = (p, q) => {
  const [a, b] = parts(p), [c, d] = parts(q);
  return a * d > c * b ? 1 : a * d < c * b ? -1 : 0;
};

const [q, k] = ["1/5", 4];
const w = width(q, k);
console.log(`width, ${k} fresh candidates: ${w}`);
for (const rho of ["1/10", "1/5", "3/10"]) {
  const d = depth(q, rho, k);
  const word = { 1: "above width", 0: "equal", [-1]: "below width" }[compare(d, w)];
  console.log(`depth, 1 revised ${k - 1} times, rho ${rho}: ${d}, ${word}`);
}

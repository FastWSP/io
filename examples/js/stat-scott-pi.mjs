import { measure } from "@fastwsp/fastwsp";
const { interCoder } = measure.stat;
const about = (q) => {
  const [n, d = "1"] = q.split("/");
  return (Number(n) / Number(d)).toFixed(4);
};
const run = (...parts) => parts.flatMap(([v, n]) => Array(n).fill(v));

// Scott pools the two coders:
// chance is the square of each category's share of all the labels
// Artstein & Poesio (2008), Table 4, item for item
let first = run([0, 46], [1, 44], [2, 10]);
let second = run([0, 46], [0, 6], [1, 32], [2, 6], [2, 10]);
let t = interCoder(first, second, 3);
console.log(`observed ${t.observed}; by chance, pooled: ${t.scottExpected}`);
const [pi, kappa] = [t.scottPi, t.cohenKappa];
console.log(`pi = ${pi}, about ${about(pi)}; kappa = ${kappa}, about ${about(kappa)}`);

// where the coders lean differently, Cohen's chance falls and kappa climbs above pi
first = run([0, 60], [1, 40]);
second = run([0, 30], [1, 30], [0, 10], [1, 30]);
t = interCoder(first, second, 2);
console.log(
  `one leans 60/40, the other 40/60: observed ${t.observed}, ` +
    `pi ${t.scottPi}, kappa ${t.cohenKappa}`,
);

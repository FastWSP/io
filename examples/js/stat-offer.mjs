import { measure } from "@fastwsp/fastwsp";
const { offer, randomPick, randomPickCases } = measure.stat;

const q = "1/5";
for (const k of [1, 2, 4, 8]) {
  console.log(
    `k = ${k}: a right one among them ${offer(q, k)}, ` +
      `a random pick right ${randomPick(q, k)}`,
  );
}
const cases = randomPickCases([[1, 4], [2, 4], [0, 3]]);
console.log("cases of 1 right in 4, 2 in 4, 0 in 3: a random pick right", cases);

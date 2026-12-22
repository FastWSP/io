import { measure } from "@fastwsp/fastwsp";
const { averagePrecision } = measure.rank;

// The TREC appendix's example: relevant documents at ranks 1, 2, 4 and 7
const gains = [1, 1, 0, 1, 0, 0, 1];
for (const base of [null, 4, 5]) {
  const ap = averagePrecision(gains, base);
  const over = base === null ? "the relevant retrieved" : `a recall base of ${base}`;
  console.log(`over ${over}: AP = ${ap.exact}, held in ${ap.bounds}`); // (1 + 1 + 3/4 + 4/7) over the count
}

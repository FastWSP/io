import { ground, measure } from "@fastwsp/fastwsp";
const { normalizedCumulatedGain, normalizedDiscountedCumulatedGain } = measure.rank;
const { Interval } = ground.num;

// Järvelin & Kekäläinen's (2000) ranking: each document's gain, 0 where it is not relevant
const gains = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0];
// the topic's relevant documents by their gains; the ideal ranking is them highest first,
// 3, 3, 3, 2, 2, 2, 1, 1, 1, 1
const recallBase = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1];
// nCG exact, nDCG each an interval that holds the quotient
const ncg = normalizedCumulatedGain(gains, recallBase);
const ndcg = normalizedDiscountedCumulatedGain(gains, recallBase, 2);
for (let i = 0; i < gains.length; i++) {
  const interval = new Interval(ndcg.lo[i], ndcg.hi[i]);
  console.log(`rank ${i + 1}: nCG ${ncg[i]}, nDCG ${interval}`);
}

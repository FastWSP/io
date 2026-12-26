import { ground, measure } from "@fastwsp/fastwsp";
const { cumulatedGain, discountedCumulatedGain } = measure.rank;
const { Interval } = ground.num;

// Järvelin & Kekäläinen's (2000) ranking: each document's gain, 0 where it is not relevant
const gains = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0];
// the cumulated gain exact; each discounted one an interval
const cg = cumulatedGain(gains);
const dcg = discountedCumulatedGain(gains, 2);
for (const [i, g] of gains.entries()) {
  const interval = new Interval(dcg.lo[i], dcg.hi[i]);
  console.log(`rank ${i + 1}: gain ${g}, CG ${cg[i]}, DCG ${interval}`);
}

import { measure } from "@fastwsp/fastwsp";
const { se, seVariance, sePaired, sePairedVariance } = measure.stat;

const m = 128;
for (const right of [102, 107]) {
  const p = `${right}/${m}`;
  console.log(`${right} of ${m} right: SE ${se(p, m)}, squared ${seVariance(p, m)}`);
}
console.log(`won 7, lost 2 of ${m}: paired SE ${sePaired(7, 2, m)}, squared ${sePairedVariance(7, 2, m)}`);

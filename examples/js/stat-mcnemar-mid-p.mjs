import { measure } from "@fastwsp/fastwsp";
const { mcnemar } = measure.stat;
const about = (q) => {
  const [n, d = "1"] = q.split("/");
  return (Number(n) / Number(d)).toFixed(4);
};

// Fagerland, Lydersen & Laake (2013): the mid-p is the exact p
// less the chance of the count seen
for (const [study, wins, losses] of [["Bentur et al.", 1, 7], ["Cavo et al.", 6, 16]]) {
  const t = mcnemar(wins, losses);
  const [p, mid] = [t.exact, t.midExact];
  console.log(
    `${study}: ${wins} against ${losses}, exact p ${p} (${about(p)}), ` +
      `mid-p ${mid} (${about(mid)})`,
  );
}
// at the 5% level the two part: the exact test is the more cautious
const cavo = mcnemar(6, 16);
const exact = cavo.bounds.lo > 0.05 ? "above" : "below";
const mid = cavo.midBounds.hi < 0.05 ? "below" : "above";
console.log(`6 against 16 at 0.05: the exact p is ${exact}, the mid-p ${mid}`);
// equal counts: 1 less half the chance of the count seen, so 1/2 with no discordant item
const [none, one] = [mcnemar(0, 0), mcnemar(1, 1)];
console.log(`none against none: mid-p ${none.midExact}; 1 against 1: mid-p ${one.midExact}`);
// at 127 discordant items no mid-p fits 128 bits; its interval holds it
const odd = mcnemar(63, 64);
const fraction = odd.midExact === null ? "past 128 bits" : odd.midExact;
console.log(`63 against 64: p ${odd.exact}, mid-p ${fraction}, in ${odd.midBounds}`);

import { measure } from "@fastwsp/fastwsp";
const { mcnemar } = measure.stat;
const about = (q) => { const [n, d = "1"] = q.split("/"); return (Number(n) / Number(d)).toFixed(4); };

// Fagerland, Lydersen & Laake (2013): the mid-p is the exact p less the chance of the count seen
for (const [study, wins, losses] of [["Bentur et al.", 1, 7], ["Cavo et al.", 6, 16]]) {
  const t = mcnemar(wins, losses);
  console.log(`${study}: ${wins} against ${losses}, exact p ${t.exact} (${about(t.exact)}), mid-p ${t.midExact} (${about(t.midExact)})`);
}
// at the 5% level the two part: the exact test is the more cautious
const cavo = mcnemar(6, 16);
console.log(`6 against 16 at 0.05: the exact p is ${cavo.bounds.lo > 0.05 ? "above" : "below"}, the mid-p ${cavo.midBounds.hi < 0.05 ? "below" : "above"}`);
// equal counts: 1 less half the chance of the count seen, so 1/2 with no discordant item
console.log(`none against none: mid-p ${mcnemar(0, 0).midExact}; 1 against 1: mid-p ${mcnemar(1, 1).midExact}`);
// at 127 discordant items no mid-p fits 128 bits; its interval holds it
const odd = mcnemar(63, 64);
console.log(`63 against 64: p ${odd.exact}, mid-p ${odd.midExact === null ? "past 128 bits" : odd.midExact}, in ${odd.midBounds}`);

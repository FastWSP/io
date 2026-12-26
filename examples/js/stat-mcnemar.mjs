import { measure } from "@fastwsp/fastwsp";
const { mcnemar } = measure.stat;
const about = (q) => {
  const [n, d = "1"] = q.split("/");
  return (Number(n) / Number(d)).toFixed(4);
};

// Fagerland, Lydersen & Laake (2013), their two worked tables:
// only the pairs that disagree count
for (const [study, wins, losses] of [["Bentur et al.", 1, 7], ["Cavo et al.", 6, 16]]) {
  const p = mcnemar(wins, losses).exact;
  console.log(`${study}: ${wins} against ${losses}, exact p = ${p}, about ${about(p)}`);
}
// which of the two is called the first changes nothing,
// and equal counts show no difference at all
console.log(
  `7 against 1: p = ${mcnemar(7, 1).exact}; ` +
    `12 against 12: p = ${mcnemar(12, 12).exact}; ` +
    `none against none: p = ${mcnemar(0, 0).exact}`,
);
// past 127 discordant items the fraction passes 128 bits; the interval always holds the p
const large = mcnemar(400, 600);
const exact = large.exact === null ? "no fraction of 128 bits" : large.exact;
console.log(`400 against 600: ${exact}, and p lies in ${large.bounds}`);
try {
  mcnemar(2 ** 28 + 1, 2 ** 29);
} catch (e) {
  console.log("a smaller count past the walk's steps:", e.name, e.message);
}

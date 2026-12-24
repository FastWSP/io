import { ground } from "@fastwsp/fastwsp";
const { Splitter, logLikelihood, pairLikelihood } = ground.lex;

// fastwsp holds no language: the rules that cut a text into words come in as a value
const splitter = Splitter.read("splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\nlist-markers\napostrophes '\njoiners . ,");
const text = "High water came at noon. The keeper lit the lamp at dusk, and the lamp burned all night. " +
  "At low water the rocks stood clear, and the keeper walked out to count the seals. High water covered the rocks again by dark. " +
  "At low water next day the seals were gone. The keeper wrote it down: low water at six, high water at noon, the lamp lit at dusk.";
const words = splitter.words(text);
const count = (word) => words.filter((w) => w === word).length;
const follows = (first, second) => words.filter((w, i) => i > 0 && words[i - 1] === first && w === second).length;
console.log(`${words.length} words; low ${count("low")} times, water ${count("water")}, the ${count("the")}, keeper ${count("keeper")}`);
// does the second word follow the first more often than it follows any other word? 7.88 is the 99.5% point of chi-squared
const way = (found) => (found.ordering > 0 ? "more often than after other words" : found.ordering < 0 ? "less often than after other words" : "as often as after other words");
const over = (found, threshold) => { const said = found.reaches(threshold); return said === null ? "too near to say" : said ? "yes" : "no"; };
for (const [first, second] of [["low", "water"], ["the", "keeper"], ["at", "noon"], ["the", "the"]]) {
  const found = pairLikelihood(follows(first, second), count(first), count(second), words.length);
  const [k1, n1, k2, n2] = found.counts;
  console.log(`  ${first} ${second}: ${k1} of ${n1} against ${k2} of ${n2}, ${way(found)}, ratio about ${found.ratio.lo.toFixed(2)}, over 7.88: ${over(found, "788/100")}`);
  found.free();
}

// Dunning (1993), rows of his Table 2 by their four counts, of 31,777 pairs each: the pair, the first word without
// the second, the second without the first, and neither. Read by rows or by columns, the ratio is the one he prints
for (const [printed, ab, aOnly, bOnly, neither] of [["270.72", 110, 2442, 111, 29114], ["263.90", 29, 13, 123, 31612], ["167.23", 10, 0, 3, 31764], ["61.61", 3, 0, 0, 31774]]) {
  const rows = logLikelihood(ab, ab + aOnly, bOnly, bOnly + neither), columns = logLikelihood(ab, ab + bOnly, aOnly, aOnly + neither);
  console.log(`  printed ${printed}: by rows ${rows.ratio.lo.toFixed(2)}, by columns ${columns.ratio.lo.toFixed(2)}, each enclosed within ${rows.ratio.hi - rows.ratio.lo < 1e-9 && columns.ratio.hi - columns.ratio.lo < 1e-9 ? "a billionth" : "more"}`);
  rows.free(); columns.free();
}

// Kiss & Strunk (2006), Table 1: four words after a sentence's end, of 35,775 ends among 847,207 tokens, the count
// of their Table 7. All four pass their threshold of 30; only which way each leans tells a word that starts
// sentences from one that seldom does
for (const [word, second, pair] of [["ist", 9758, 182], ["zu", 7643, 71], ["dennoch", 231, 80], ["erstens", 38, 21]]) {
  const found = pairLikelihood(pair, 35775, second, 847207);
  console.log(`  ${word}: ratio about ${found.ratio.lo.toFixed(4)}, over 30: ${over(found, 30)}, ${way(found)}`);
  found.free();
}

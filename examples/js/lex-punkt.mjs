import { ground } from "@fastwsp/fastwsp";
const { PunktFold, Splitter, punktTypes } = ground.lex;

// fastwsp holds no language, and these rules list no abbreviation: the text's own counts
// have to find them
const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\n" +
    "abbreviations\ninitials no\nlist-markers\napostrophes '\njoiners . ,",
);
const text = "The boat left at 6 a.m. with Capt. Reed at the helm. By 9 a.m. the swell " +
  "stood at approx. two metres. Dr. Hale read the glass at noon. It fell a " +
  "point an hour. At 2 p.m. Dr. Hale asked Capt. Reed to turn for home. The " +
  "boat was back by 5 p.m. and the wind fell. Dr. Hale wrote it all down at 7 " +
  "p.m. that night.";
const types = punktTypes(splitter, text);
console.log(
  `${types.tokens} tokens, ${types.periods} of them ending in one full stop, ` +
    `of ${types.types.length} types`,
);
// short and always before a full stop: an abbreviation;
// long, seen seldom, or seen without one: an ordinary word
const shown = ["capt", "dr", "fell", "noon", "p.m"];
for (const t of types.types.filter((t) => shown.includes(t.word))) {
  console.log(
    `  ${t.word}: ${t.withPeriod} with a full stop, ${t.withoutPeriod} without, ` +
      `score about ${t.score[0].toFixed(4)}, ${t.verdict}`,
  );
}
// the list learnt goes into the rules, and a full stop after one of its types
// ends no sentence
const learnt = splitter.withAbbreviations(types.abbreviations);
console.log(
  `learnt: ${types.abbreviations.join(", ")}; the text is ` +
    `${splitter.split(text).sentences().length} sentences before, ` +
    `${learnt.split(text).sentences().length} after`,
);

// Kiss & Strunk (2006), rows of their Table 2 by its counts, in their sample of
// 351,529 tokens; 20,994 of them ending in a full stop fit the ratios the table prints
const fold = new PunktFold(splitter);
const rows = [["n.h", 5, 0], ["u.s.a", 5, 0], ["alex", 8, 2], ["ore", 5, 1], ["mo", 8, 3]];
for (const [word, k, c] of rows) fold.addCounts(word, k, c);
fold.addCounts("x".repeat(40), 20994 - 31, 0);
fold.addTokens(351529 - 20994 - 6);
for (const t of fold.result().types.filter((t) => t.length < 40)) {
  console.log(
    `  ${t.word}: log λ about ${t.logLambda[0].toFixed(2)}, ` +
      `score in [${t.score[0]}, ${t.score[1]}], ${t.verdict}`,
  );
}
fold.free();

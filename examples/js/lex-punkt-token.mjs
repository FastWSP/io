import { ground } from "@fastwsp/fastwsp";
const { PunktContextFold, Splitter, punktMarks, punktTypes } = ground.lex;

// fastwsp holds no language, and these rules list no abbreviation: the text's own counts
// have to find them
const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\n" +
    "abbreviations\ninitials no\nlist-markers\napostrophes '\njoiners . ,",
);
const text = "The boat left at 6 a.m. with Capt. J. Reed at the helm. By 9 a.m. the swell " +
  "stood at two metres. Dr. Hale read the glass at noon. It fell a point an " +
  "hour. At 2 p.m. Dr. Hale asked Capt. J. Reed to turn for home. The boat was " +
  "back by 5 p.m. The wind fell at dusk. Dr. Hale wrote it all down at 7 p.m. " +
  "that night.";
// every full stop that ends a token gets a mark: the type stage's tag first, then what the
// token after it makes of it
const marks = punktMarks(splitter, text);
const tagged = (tag) => marks.filter((m) => m.tag === tag).length;
const before = (m) => text.slice(0, m.end).split(" ").at(-1);
const after = (m) => text.slice(m.end).trim().split(" ")[0];
const shown = (m) =>
  `${before(m)} before ${after(m)}: ${m.first}, then ${m.tag} (${m.reason})`;
const ended = marks.filter((m) => m.endsSentence).length;
console.log(
  `${marks.length} full stops: ${tagged("A")} tagged A, ${tagged("S")} S, ` +
    `${tagged("AS")} AS; a sentence ends at ${ended} of them`,
);
// p.m. is an abbreviation, and The after it is a word the text writes lower-case too, and
// never upper-case inside a sentence: a sentence ends there as well
for (const m of marks.filter((m) => m.reason !== "type")) console.log(`  ${shown(m)}`);
const types = punktTypes(splitter, text);
const learnt = splitter.withAbbreviations(types.abbreviations);
console.log(
  `sentences: ${splitter.split(text).sentences().length} by the rules alone, ` +
    `${learnt.split(text).sentences().length} with the list the type stage learnt ` +
    `(${types.abbreviations.join(", ")}), ${ended} by the marks`,
);

// Capt. stands twice, too seldom for the type stage to learn it, so the learnt list and
// the marks both end a sentence after it. The fold takes any list: the one learnt, and
// with it a type the caller knows
const abbreviations = [...types.abbreviations, "capt"];
const fold = new PunktContextFold(splitter, abbreviations);
fold.add(text);
const context = fold.result();
const ends = context.marks(text).filter((m) => m.endsSentence).map(before);
console.log(`with capt handed in: ${ends.length} sentences, ending ${ends.join(" ")}`);
// the four facts the orthographic heuristic reads of a type
const yes = (fact) => (fact ? "yes" : "no");
for (const word of ["the", "reed"]) {
  const [upper, lower, upperInside, lowerAfterEnd] = context.written(word);
  console.log(
    `  ${word}: written upper-case ${yes(upper)}, lower-case ${yes(lower)}, ` +
      `upper-case inside a sentence ${yes(upperInside)}, ` +
      `lower-case after a sure end ${yes(lowerAfterEnd)}`,
  );
}
// a single letter or a number and the type after it, tied by Dunning's ratio where it
// reaches the paper's 7.88
console.log(
  `thresholds ${context.thresholds.join(" and ")}: ` +
    `${context.collocations.length} collocations, ` +
    `${context.starters.length} frequent sentence starters, ` +
    `${context.undecided} ties left undecided`,
);
for (const { first, second, counts: [k1, n1, k2, n2], ratio } of context.collocations) {
  console.log(
    `  ${first} ${second}: ${k1} of ${n1} against ${k2} of ${n2}, ` +
      `ratio about ${ratio[0].toFixed(2)}`,
  );
}
fold.free(); context.free();

// with the first threshold at 20 no pair is a collocation, and J. still ends nothing: Reed
// is upper-case and never written lower-case, a name
const strict = new PunktContextFold(splitter, abbreviations, 20, 30);
strict.add(text);
const held = strict.result();
const j = held.marks(text).find((m) => before(m) === "J.");
console.log(`at 20: ${held.collocations.length} collocations; ${shown(j)}`);
strict.free(); held.free();

import { ground } from "@fastwsp/fastwsp";
const { blockScores } = ground.lex;

const vocabulary = ["goal", "match", "team", "score", "bread", "oven", "sugar", "flour"];
const sport = "goal match team goal score match team goal the match score team goal match " +
  "the team score goal match team";
const food = "bread oven sugar flour bread the oven sugar bread flour oven sugar the " +
  "bread flour sugar oven bread sugar flour";
const words = `${sport} ${food} ${sport.split(" ").slice(0, 12).join(" ")}`.split(" ");
// a token is a term's index, or none for a stop word,
// which counts towards its sequence's size only
const tokens = words.map((w) => (vocabulary.includes(w) ? vocabulary.indexOf(w) : null));

// Hearst (1997): sequences of w = 4 tokens; at each gap, the cosine of the counts
// of the k = 2 sequences either side
const scores = blockScores(tokens, 4, 2, 16);
console.log(`${tokens.length} tokens, ${scores.length} gaps between sequences of 4`);
console.log("scores at 16 places:", scores.join(" "));
for (const [gap, s] of scores.entries()) {
  if (s === "0") {
    const after = 4 * (gap + 1);
    console.log(`gap ${gap}, after token ${after}: the blocks either side share no term`);
  }
}

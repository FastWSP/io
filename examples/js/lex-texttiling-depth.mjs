import { ground } from "@fastwsp/fastwsp";
const { blockScores, tile } = ground.lex;

const vocabulary = ["goal", "match", "team", "score", "bread", "oven", "sugar", "flour"];
const sport = "goal match team goal score match team goal the match score team goal match " +
  "the team score goal match team";
const food = "bread oven sugar flour bread the oven sugar bread flour oven sugar the " +
  "bread flour sugar oven bread sugar flour";
const words = `${sport} ${food} ${sport.split(" ").slice(0, 12).join(" ")}`.split(" ");
const tokens = words.map((w) => (vocabulary.includes(w) ? vocabulary.indexOf(w) : null));
const scores = blockScores(tokens, 4, 2, 16);

// TextTiling's depth stage on any exact gap scores: smoothed, each gap's depth,
// then the boundaries, deepest first
for (const cutoff of ["liberal", "conservative", "40000"]) {
  const t = tile(scores, 2, 1, cutoff, 2);
  console.log(`cutoff ${cutoff}: boundaries at gaps [${t.boundaries.join(", ")}]`);
}
const t = tile(scores, 2, 1, "conservative", 2);
console.log("smoothed:", t.smoothed.join(" "));
console.log("depths:", t.depths.join(" "));
const after = t.boundaries.map((g) => 4 * (g + 1));
console.log("so the topics change after tokens", after.join(", "));

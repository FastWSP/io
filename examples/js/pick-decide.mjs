import { ground } from "@fastwsp/fastwsp";
const { Decision, Rule, decide, verifyDecision } = ground.pick;

// what the checker says of a decision: that it holds, or each reason it fails, a line each
const verdict = (reasons) => (reasons.length ? ["fails", ...reasons].join("\n  ") : "holds");

// four cakes at a village show, each marked out of 10 by three judges; a cake's score is
// its mean mark, an exact fraction
const cakes = ["lemon", "ginger", "plum", "walnut"];
const marks = [[8, 9, 9], [9, 9, 7], [7, 8, 8], [9, 8, 9]];
const scores = marks.map(([a, b, c]) => `${a + b + c}/3`);
const scored = cakes.map((cake, i) => `${cake} ${scores[i]}`).join(", ");
console.log(`the scores: ${scored}`);

// a decision names every cake within the margin of the best, or none, and never picks
// among them: one is a choice, two or more a tie the show settles by its own rule
const named = (options) => options.map((i) => cakes[i]).join(", ");
const told = (d) => `${d.verdict} ${named(d.tied)}; best ${d.best}, the rest ${d.gap} behind`;
const level = decide(scores, new Rule(0));
console.log(`at a margin of 0: ${told(level)}`);
const near = decide(scores, new Rule("1/3"));
console.log(`at a margin of 1/3: ${told(near)}`);
// with walnut withdrawn, lemon leads ginger by more than the margin: it is chosen
const three = decide(scores.slice(0, 3), new Rule(0));
const lead = `${cakes[three.choice]} ${three.verdict}, ahead by ${three.gap}`;
console.log(`walnut withdrawn: ${lead}`);
// a floor the best must reach: a prize only at a score of 9 or more, so none is given
const floor = decide(scores, new Rule(0, undefined, 9));
console.log(`a prize at 9 or more: ${floor.verdict}, best ${floor.best}, none tied`);

// the decision carries its rule, and its text is its bytes; the SHA-256 names it
const parts = level.text().trimEnd().split("\n");
console.log(`its text: ${parts.join("; ")}`);
console.log(`digest ${level.digest().slice(0, 16)}; at 1/3, ${near.digest().slice(0, 16)}`);
// a mark more for every cake from every judge moves the best by 1 and nothing else
const raised = decide(marks.map(([a, b, c]) => `${a + b + c + 3}/3`), new Rule(0));
console.log(`a mark more each: ${told(raised)}`);

// the checker reads the scores and a decision, and calls nothing of decide
console.log(`the decision made: ${verdict(verifyDecision(scores, level))}`);
// lemon alone, walnut left out of the tie
const alone = new Decision(new Rule(0), 4, "26/3", [0], "1/3");
console.log(`lemon alone: ${verdict(verifyDecision(scores, alone))}`);
// the tie as it is, the rest said to be 1 behind
const wide = new Decision(new Rule(0), 4, "26/3", [0, 3], 1);
console.log(`a gap of 1: ${verdict(verifyDecision(scores, wide))}`);
for (const value of [level, near, three, floor, raised, alone, wide]) value.free();

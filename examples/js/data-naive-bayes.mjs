import { ground, make } from "@fastwsp/fastwsp";
const { NaiveBayesFold } = make.data;
const { decide } = ground.net;

const vocabulary = ["goal", "match", "team", "bread", "oven", "sugar"];
const classes = ["sport", "food"];
const sport = [[0, 1, 2], [0, 0, 2], [1, 2, 2], [0, 1]];
const food = [[3, 4], [3, 5, 5], [4, 5, 3], [5, 4]];

// counted as a fold: documents a class and each term's occurrences a class, nothing else kept
const fold = new NaiveBayesFold(vocabulary.length, classes.length);
for (const d of sport) fold.add(d, 0);
for (const d of food) fold.add(d, 1);
console.log(`documents [${fold.documents.join(", ")}], tokens [${fold.tokens.join(", ")}], 'goal' in sport ${fold.count(0, 0)} times`);

// log theta_c + sum N_t log theta_t|c, in base 2 at 16 places, the same bits on every platform
const query = [0, 2, 4]; // goal, team, oven
const s = fold.scores(query, 16).map(BigInt);
console.log("scores for 'goal team oven':", `[${s.join(", ")}]`);
const [lead, n] = [s[0] - s[1], query.length];
console.log(`sport leads by ${lead} units; a lead past 2(1 + ${n}) = ${2 * (1 + n)} decides the real posterior`);

// the same scores compiled into a one-layer network: decide chooses as the scores do
const net = fold.network(16);
const counts = vocabulary.map((_, t) => query.filter((q) => q === t).length);
console.log(`compiled: ${net.widths.join("-")} linear, it chooses ${classes[decide(net, counts)]}`);

// counted in two places and merged, the same fold; a word outside the vocabulary is counted aside
const [here, there] = [new NaiveBayesFold(6, 2), new NaiveBayesFold(6, 2)];
for (const d of sport) here.add(d, 0);
for (const d of food) there.add(d, 1);
here.merge(there);
console.log("merged:", here.equals(fold) ? "the same fold" : "different");
fold.add([0, 9], 0);
console.log(`a document with a term past the vocabulary: ${fold.outside} token counted aside`);

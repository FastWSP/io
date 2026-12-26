import { ground, search } from "@fastwsp/fastwsp";
const { decide } = ground.net;
const { parse, render } = ground.text;
const { averagedPerceptron, perceptron } = search.repair;

const vocabulary = ["goal", "match", "team", "bread", "oven", "sugar"];
const sport = [[0, 1, 2], [0, 0, 2], [1, 2, 2], [0, 1]];
const food = [[3, 4], [3, 5, 5], [4, 5, 3], [5, 4]];
const counts = (d) => vocabulary.map((_, t) => d.filter((x) => x === t).length);
const points = [...sport.map((d) => [counts(d), 0]), ...food.map((d) => [counts(d), 1])];
const name = ["sport", "food"];

// Collins (2002): one row and one bias a class;
// a mistake adds the point to its class's row and takes it from the chosen
const zeros = parse("arch 6-2 linear");
const run = perceptron(zeros, points, 10);
for (const [p, i, chosen] of run.mistakes) {
  console.log(`pass ${p}: point ${i} (${name[points[i][1]]}) was taken for ${name[chosen]}`);
}
const converged = run.converged ? "yes" : "no";
console.log(
  `converged: ${converged}, after ${run.passes} passes; ` +
    `${run.edit.length} weights changed from zeros`,
);
console.log(render(run.network));

// the averaged perceptron: each weight the exact mean of its values
// after every point of every pass
const avg = averagedPerceptron(zeros, points, 10);
console.log(render(avg.network));
const fresh = counts([1, 4, 5]); // match, oven, sugar
const [a, b] = [decide(run.network, fresh), decide(avg.network, fresh)];
console.log(`'match oven sugar': ${name[a]} and ${name[b]}`);

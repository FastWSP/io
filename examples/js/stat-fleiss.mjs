import { measure } from "@fastwsp/fastwsp";
const { ManyCodersFold, manyCoders, verifyManyCoders, interCoder } = measure.stat;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// what a checker says: that it holds, or its first reason
const verdict = (reasons) => (reasons.length ? `fails: ${reasons[0]}` : "holds");

// three judges at the village show grade each of eight jars of jam 0 gold, 1 silver or
// 2 nothing; a row counts how many judges put the jar in each, and every row sums to 3
const judged = [
  [0, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 2], [2, 2, 2], [1, 0, 1], [2, 2, 1], [0, 0, 0],
];
const rowOf = (labels) => [0, 1, 2].map((g) => labels.filter((l) => l === g).length);
const table = judged.map(rowOf);
console.log(`the rows: ${table.map((row) => row.join("")).join(" ")}`);
const jam = manyCoders(table, 3);
const counts = `counts ${jam.counts.join(" ")}, ${jam.agreeing} agreeing pairs of judgements`;
console.log(`${jam.items} jars, ${jam.coders} judges: ${counts}`);
console.log(`  observed ${jam.observed}, by chance ${jam.expected}, pi ${jam.pi}`);
console.log(`  ${jam.bytes().length} bytes, digest ${jam.digest().slice(0, 16)}`);

// the fold holds the count of each grade, never the jars: the judges' labels a jar at a
// time, in any order, give the same value, and so do two halves of the table merged
const fold = new ManyCodersFold(3, 3);
for (const labels of judged) fold.addLabels([...labels].reverse());
console.log(`folded from the labels: the same: ${fold.result().equals(jam)}`);
const [front, back] = [new ManyCodersFold(3, 3), new ManyCodersFold(3, 3)];
table.forEach((row, i) => (i < 4 ? front : back).add(row));
front.merge(back);
console.log(`  two halves merged: the same: ${front.result().equals(jam)}`);

// with two judges it is Scott's pi, as the measure of a pair gives it
const pair = new ManyCodersFold(3, 2);
for (const [a, b] of judged) pair.addLabels([a, b]);
const scott = interCoder(judged.map((l) => l[0]), judged.map((l) => l[1]), 3).scottPi;
console.log(`the first two judges: pi ${pair.result().pi}, Scott's pi ${scott}`);
// pi lies from -1/(3 - 1) to 1: least where every jar has the same row, 1 where every jar
// is unanimous
console.log(`every jar 2 gold, 1 silver: pi ${manyCoders([[2, 1, 0], [2, 1, 0]], 3).pi}`);
console.log(`every jar unanimous: pi ${manyCoders([[3, 0, 0], [0, 0, 3]], 3).pi}`);

// the checker reads the table again with its own counts, and finds a value of another
console.log(`the value: ${verdict(verifyManyCoders(table, 3, jam))}`);
const later = manyCoders(table.slice(1), 3);
console.log(`the value of the last seven jars: ${verdict(verifyManyCoders(table, 3, later))}`);

// refused: a jar only two judges graded, never filled in, and a table whose every
// judgement is one grade, where pi is 0/0
console.log(`a jar with a gap: ${refusal(() => manyCoders([[3, 0, 0], [1, 1, 0]], 3))}`);
console.log(`all gold: ${refusal(() => manyCoders([[3, 0, 0], [3, 0, 0]], 3))}`);

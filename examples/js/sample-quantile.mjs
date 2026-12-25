import { measure } from "@fastwsp/fastwsp";
const { Quantile, checkQuantile, quantile } = measure.sample;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// the nine who finished a village run, their times in seconds, fastest first
const times = [1290, 1302, 1315, 1340, 1366, 1381, 1420, 1455, 1510];

// the time a quarter of the field had beaten, by each of the nine rules, with the places
// of the two times it is formed from and the weight of the later one; none is a default
console.log(`the quarter mark of ${times.length} times:`);
for (let rule = 1; rule <= 9; rule++) {
  const q = quantile(times, "1/4", rule);
  const from = `places ${q.lowerIndex} and ${q.upperIndex}, weight ${q.weight}`;
  console.log(`  rule ${rule}: ${q.value} s, from ${from}`);
  q.free();
}

// the middle time: seven rules give the fifth runner's, and rules 3 and 4 do not
const middle = [];
for (let rule = 1; rule <= 9; rule++) {
  const q = quantile(times, "1/2", rule);
  middle.push(q.value);
  q.free();
}
console.log(`the middle time by rules 1 to 9: ${middle.join(", ")}`);

// the board lists the runners by their numbers, not their times; the check counts that
// list as it stands, and never sorts it: a time is the one at place i where fewer than i
// are below it and at least i are at or below it
const board = [1381, 1290, 1455, 1315, 1510, 1340, 1302, 1420, 1366];
const q = quantile(times, "1/4", 7);
console.log(`rule 7 at a quarter, checked against the board: ${checkQuantile(board, q)}`);
// the same claim a second slower is not refused: the check answers false
const slower = new Quantile(q.rule, q.p, q.count, q.lowerIndex, q.upperIndex, q.weight,
  q.lower, q.upper, "1316");
console.log(`the same claim at 1316 s: ${checkQuantile(board, slower)}`);

// the bytes: a line filled to 24, the count and the two places, then five fractions
const bytes = q.bytes();
const head = new TextDecoder().decode(bytes.subarray(0, 24)).trimEnd();
console.log(`${bytes.length} bytes, "${head}", digest ${q.digest().slice(0, 16)}`);
const back = Quantile.read(bytes);
console.log(`read back: ${back.equals(q)}`);

// refused: a rule with no number, the board in place of the times in order, and a share
// above the whole field
console.log(`rule 0: ${refusal(() => quantile(times, "1/2", 0))}`);
console.log(`the board as it stands: ${refusal(() => quantile(board, "1/2", 7))}`);
console.log(`five quarters: ${refusal(() => quantile(times, "5/4", 7))}`);
for (const value of [q, slower, back]) value.free();

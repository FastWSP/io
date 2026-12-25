import { ground } from "@fastwsp/fastwsp";
const { SharedRuns, commonRuns } = ground.align;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "holds";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// two bus routes: the stops are the tokens, each compared whole
const twelve = [
  "the station", "the market", "the church", "the school",
  "the park", "the mill", "the bridge", "the inn"
];
const seven = [
  "the hospital", "the market", "the church", "the school", "the library",
  "the inn", "the park", "the mill", "the bridge", "the quay"
];
// the caller states the table it allows: a cell for each pair of positions, ends included
const cells = (twelve.length + 1) * (seven.length + 1);

// every stretch of two stops or more that both routes run, as long as it goes;
// a place on a route counts from 0, as the runs and the reasons count it
const runs = commonRuns(twelve, seven, 2, cells);
const longest = `the longest ${runs.longest} stops`;
console.log(`the 12 and the 7: ${runs.count} stretches together, ${longest}`);
for (const [i, j, l] of runs.runs) {
  const stops = twelve.slice(i, i + l).join(", ");
  console.log(`  at ${i} on the 12 and ${j} on the 7: ${stops}`);
}
const bytes = runs.bytes();
console.log(`  ${bytes.length} bytes, digest ${runs.digest().slice(0, 16)}`);

// one stop is a stretch too: the inn, which the two routes reach at different places
const ones = commonRuns(twelve, seven, 1, cells);
const lone = ones.runs.filter(([, , l]) => l === 1).map(([i]) => twelve[i]);
console.log(`at one stop or more: ${ones.count} stretches; alone: ${lone.join(", ")}`);
// each stretch of l stops holds l - 1 places where both have the same two stops in a row
console.log(`places where both have the same two stops in a row: ${runs.windowPairs(2)}`);

// the checker reads the two routes and proves each stretch listed, and nothing more
console.log(`  the stretches checked: ${refusal(() => runs.check(twelve, seven))}`);
const longer = new SharedRuns(2, twelve.length, seven.length, [[1, 1, 4], [4, 6, 3]]);
console.log(`  the first a stop longer: ${refusal(() => longer.check(twelve, seven))}`);
const shorter = new SharedRuns(2, twelve.length, seven.length, [[1, 1, 2], [4, 6, 3]]);
console.log(`  the first a stop shorter: ${refusal(() => shorter.check(twelve, seven))}`);
// a stretch left out is not seen: that none is missing rests on the walk, not the checker
const fewer = new SharedRuns(2, twelve.length, seven.length, [[4, 6, 3]]);
console.log(`  the first left out: ${refusal(() => fewer.check(twelve, seven))}`);

// refused before any work
console.log(`no stop at all: ${refusal(() => commonRuns(twelve, seven, 0, cells))}`);
const short = () => commonRuns(twelve, seven, 2, cells - 1);
console.log(`a table one cell short: ${refusal(short)}`);
for (const v of [runs, ones, longer, shorter, fewer]) v.free();

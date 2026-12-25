import { ground } from "@fastwsp/fastwsp";
const { Overlap, commonRuns, overlap } = ground.align;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "holds";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// the counts an overlap holds, written out
const counts = (o) => `${o.firstDistinct} and ${o.secondDistinct}, ${o.shared} in both`;

// two forecasts for the same day: the words are the tokens, each compared whole
const monday = "rain in the morning then sun in the afternoon and rain again at night";
const tuesday = "sun in the morning then rain in the afternoon and sun again at night";
const [first, second] = [monday.split(" "), tuesday.split(" ")];
// the caller states the most words it allows read: every window of three of both, once
const windows = first.length - 2 + (second.length - 2);
const cells = windows * 3;

// a window is three words in a row; each forecast's different windows, and those in both
const three = overlap(first, second, 3, cells);
console.log(`windows of three words: ${counts(three)}, ${three.pairs} places alike`);
const inFirst = `the first in the second ${three.firstContained()}`;
console.log(`  alike: ${three.resemblance()}; ${inFirst}`);
const bytes = three.bytes();
console.log(`  ${bytes.length} bytes, digest ${three.digest().slice(0, 16)}`);
// a window of one word: the same words, so the two forecasts are alike in full
const one = overlap(first, second, 1, cells);
console.log(`windows of one word: ${counts(one)}, alike: ${one.resemblance()}`);

// a shorter forecast is held whole in the first: every window of it is one of the first's
const later = "sun in the afternoon".split(" ");
const part = overlap(later, first, 3, cells);
const held = `${part.firstContained()}, the first in it ${part.secondContained()}`;
console.log(`sun in the afternoon, in the first: ${held}`);

// checked by a count by equality alone, with no order and no sort;
// it compares every two windows: the windows of both, squared, times the width
const most = windows * windows * 3;
console.log(`  the counts recounted: ${refusal(() => three.check(first, second, most))}`);
const forged = new Overlap(3, first.length, second.length, 12, 12, 8, 8);
console.log(`  one shared too many: ${refusal(() => forged.check(first, second, most))}`);
// and the places alike tied to the runs the two forecasts share, reading no word
const table = (first.length + 1) * (second.length + 1);
const runs = commonRuns(first, second, 3, table);
const tied = refusal(() => three.checkRuns(runs));
console.log(`  tied to the ${runs.count} shared runs: ${tied}`);
const extra = new Overlap(3, first.length, second.length, 12, 12, 7, 8);
console.log(`  a place too many: ${refusal(() => extra.checkRuns(runs))}`);

// over no window a ratio is nothing over nothing, which is refused, never 0 or 1
const wide = overlap(later, later, 5, cells);
const none = refusal(() => wide.resemblance());
console.log(`windows of five words: ${counts(wide)}, alike: ${none}`);
console.log(`a window of no word: ${refusal(() => overlap(first, second, 0, cells))}`);
for (const v of [three, one, part, forged, runs, extra, wide]) v.free();

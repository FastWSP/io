import { measure } from "@fastwsp/fastwsp";
const { segmentProbes } = measure.stat;

// Ten sentences; the reference has one boundary, after sentence 4; a probe of 4 sentences
const cases = [
  ["two boundaries around it", [3, 5]],
  ["one, a sentence late", [5]],
  ["none", []],
];
for (const [name, hypothesis] of cases) {
  const p = segmentProbes(10, [4], hypothesis, 4);
  console.log(
    `${name}: Pk ${p.pk} (${p.pkPenalties} of ${p.probes}), ` +
      `WindowDiff ${p.windowDiff} (${p.windowDiffPenalties} of ${p.probes})`,
  );
}

// Pk misses a probe that covers two boundaries where the reference has one;
// WindowDiff counts them. Either may be the reference: the counts are the same both ways
const a = segmentProbes(10, [4], [3, 5], 4);
const b = segmentProbes(10, [3, 5], [4], 4);
const same = a.pk === b.pk && a.windowDiff === b.windowDiff;
console.log(
  `the two swapped: Pk ${b.pk}, WindowDiff ${b.windowDiff}, ` +
    `${same ? "the same" : "not the same"}`,
);

import { ground, make } from "@fastwsp/fastwsp";
const { decide } = ground.net;
const { ObservedFold, fromPoints } = make.data;

const [classes, domain] = [["no", "yes"], [[0, 1, 2, 3]]];
const points = [[[0], 0], [[0], 1], [[0], 0], [[1], 1], [[1], 1], [[3], 0]];

// teaching by counting: the points pass through, and only their counts stay
const fold = new ObservedFold(domain, classes);
fold.addAll(points.slice(0, 4), "aim");
for (const [x, y] of points.slice(4)) fold.add(x, y, "select");
// then compiling: the majority lookup of the counts, as a network, whenever it is read
const lookup = fold.result();
const conflicts = lookup.conflicts.map((x) => x.join(" ")).join(", ");
console.log(
  `${fold.seen} points counted, ceiling ${lookup.ceiling}, seen in two classes:`,
  conflicts,
);
const answers = [0, 1, 2, 3].map((v) => `${v} ${classes[decide(lookup.reference, [v])]}`);
console.log("the majority lookup:", answers.join(", "));
const listed = fromPoints(domain, classes, points).table.reference;
const same = lookup.reference.equals(listed) ? "yes" : "no";
console.log("the network from_points compiles from the list:", same);

// counted in two places, merged, written and read back: the same counts as one fold
const [here, there] = [new ObservedFold(domain, classes), new ObservedFold(domain, classes)];
here.addAll(points.slice(0, 4), "aim");
there.addAll(points.slice(4), "select");
here.merge(there);
const read = ObservedFold.read(here.bytes());
const back = read.bytes().join() === fold.bytes().join() ? "yes" : "no";
console.log(`merged, ${here.bytes().length} bytes, read back as one fold: ${back}`);

try {
  fold.add([2], 0, "report");
} catch (e) {
  console.log("a point of the report part:", e.name, e.message);
}

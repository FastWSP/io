import { ground } from "@fastwsp/fastwsp";
const { Span, checkCover, cover } = ground.span;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// a label is a number whose meaning is the caller's: this program names its three here
const kinds = ["name", "place", "quotation"];
const [name, place, quotation] = [0, 1, 2];
// one line, in ASCII so that a position counts bytes, characters and UTF-16 units alike
const line = "Tom wrote 'meet me at Paddington' and took the train to Bath.";
// the marks two readers made on it, each a stretch [start, end) and a label: both
// marked the name, and one took the quote marks into the quotation and the other did not
const first = [new Span(0, 3, name), new Span(10, 33, quotation), new Span(56, 60, place)];
const second = [new Span(22, 32, place), new Span(0, 3, name), new Span(11, 32, quotation)];
const marks = [...first, ...second];

// the cover cuts the line where its set of labels changes, and nowhere else: each run, in
// order, has the labels of the marks that contain its positions, and a gap has none
const both = cover(line.length, marks);
console.log(`${marks.length} marks over ${both.length} positions: ${both.count} runs`);
const pieces = [];
for (const run of both.runs()) {
  const piece = line.slice(run.start, run.end);
  const names = run.labels.map((label) => kinds[label]);
  const carried = names.length === 0 ? "gap" : names.join(", ");
  console.log(`  [${run.start}, ${run.end}) ${carried}: "${piece}"`);
  pieces.push(piece);
}
// every position lies in exactly one run, so the pieces joined are the line
const whole = pieces.join("") === line;
console.log(`the pieces joined are the line: ${whole}`);

// its bytes: the head line "span-cover 1", then the length, the number of runs and
// each run's start, end and number of labels, 8 bytes each, and its labels, 4 bytes each
const size = both.bytes().length;
const digest = both.digest();
console.log(`${size} bytes, digest ${digest.slice(0, 16)}`);
// the digest is the SHA-256 of the bytes, and the order the marks come in changes neither
const turned = cover(line.length, [...second, ...first]);
const same = turned.digest() === digest;
console.log(`with the second reader's marks first, the same digest: ${same}`);

// checked apart: the checker makes each label's union by a sort and a merge of its own,
// and calls nothing of the method that made the cover
const checked = checkCover(line.length, marks, both);
console.log(`checked against the ${marks.length} marks: ${checked}`);
// the first reader's cover does not carry the place the second marked in the quotation
const alone = cover(line.length, first);
const other = checkCover(line.length, marks, alone);
console.log(`the first reader's cover, ${alone.count} runs, against all the marks: ${other}`);

// a stretch is given start first: the quotation given end first is refused
const backwards = refusal(() => new Span(32, 11, quotation));
console.log(`given end first: ${backwards}`);
for (const value of [both, turned, alone, ...marks]) value.free();

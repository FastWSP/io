import { ground } from "@fastwsp/fastwsp";
const { Nesting, Span, checkNesting, nest } = ground.span;

// a short letter, in ASCII: a character is one byte, one scalar value and one UTF-16 unit
const lines = [
  "Dear Ann,",
  "The well is full again. Old Tom said 'the rain came at last' and laughed.",
  "We stay a week.",
];
const text = lines.join("\n");
// an interval around a piece of the letter, with a label whose meaning is the caller's
const kinds = ["letter", "paragraph", "sentence", "quotation", "underline"];
const around = (label, piece) => {
  const start = text.indexOf(piece);
  return new Span(start, start + piece.length, label);
};
// given out of order: the last paragraph twice, as a paragraph and as its one sentence, and
// an underline that ends where the quotation starts
const given = [
  around(1, lines[2]),
  around(2, "The well is full again."),
  around(3, "'the rain came at last'"),
  around(0, text),
  around(4, "Old Tom said "),
  around(2, "Old Tom said 'the rain came at last' and laughed."),
  around(1, lines[1]),
  around(2, "We stay a week."),
];

// no two cross, so nest gives the forest: each interval's parent, the innermost that contains
// it, and its depth, how many do. Of two equal intervals the one given later is the inner;
// two that only touch do not cross, and neither contains the other
const nesting = nest(given);
const forest = nesting.forest;
console.log(`a letter of ${text.length} characters, and ${given.length} intervals that nest:`);
for (const [i, { start, end, label }] of given.entries()) {
  const parent = forest.parent(i);
  const placed = parent === undefined ? "a root" : `parent ${parent}`;
  const depth = forest.depth(i);
  console.log(`  ${i} ${kinds[label]} [${start}, ${end}): ${placed}, depth ${depth}`);
}
// at a position, every interval that contains it, outermost first, down to the innermost
for (const word of ["Dear", "said", "rain", "week"]) {
  const at = text.indexOf(word);
  const chain = forest.chain(at).map((i) => `${i} ${kinds[given[i].label]}`).join(" > ");
  const innermost = forest.innermost(at);
  console.log(`${word} at ${at}: ${chain}; the innermost ${innermost}`);
}

// one more underline, from inside the quotation to past its end: the two cross, the first
// starting before the second, the second starting inside the first and ending past it
const marked = [...given, around(4, "at last' and laughed.")];
const crossed = nest(marked);
const [first, second] = crossed.crossing;
const [a, b] = [marked[first], marked[second]];
const order = `${a.start} < ${b.start} < ${a.end} < ${b.end}`;
console.log(`with one more underline, ${first} and ${second} cross: ${order}`);

// checkNesting reads the intervals and an answer, and calls nothing of nest: both hold
const forestHolds = checkNesting(given, nesting);
const crossingHolds = checkNesting(marked, crossed);
console.log(`checked: the forest ${forestHolds}, the crossing ${crossingHolds}`);
// as bytes, a head line and a count take 22, then each interval 28, its parent's index the
// last 8, little-endian. Nesting.read tests structure: the quotation put under its
// grandparent is read, and checkNesting answers false, since there it overlaps sentence 5
const grandparent = forest.parent(forest.parent(2));
const data = nesting.bytes();
data[22 + 28 * 2 + 20] = grandparent;
const forged = Nesting.read(data);
const forgedHolds = checkNesting(given, forged);
console.log(`the quotation given ${grandparent} for a parent: ${forgedHolds}`);
for (const value of [nesting, forest, crossed, forged, ...marked]) value.free();

import { ground } from "@fastwsp/fastwsp";
const { Rows, StrongComponents, strongCheck, strongComponents } = ground.graph;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "holds";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// a town centre after the new plan of one-way streets: each street runs from a place to
// another or round back to it, with the minutes it takes, which the parts never read
const places = [
  "the station", "the square", "the church", "the market",
  "the park", "the harbour", "the library", "the hospital"
];
const at = new Map(places.map((name, i) => [name, i]));
const streets = [
  ["the station", "the square", 4], ["the square", "the church", 2],
  ["the church", "the market", 3], ["the market", "the square", 2],
  ["the market", "the park", 5], ["the park", "the harbour", 3],
  ["the harbour", "the park", 3], ["the church", "the library", 2],
  ["the park", "the hospital", 4], ["the hospital", "the hospital", 1]
];
const ends = (k) => streets.map((street) => at.get(street[k]));
const rows = new Rows(places.length, ends(0), ends(1), streets.map((street) => street[2]));

// the places that reach each other both ways, each part numbered so that every street
// between two parts runs from a lower number to a higher
const parts = strongComponents(rows);
const [part, order] = [parts.part(), parts.order()];
const count = `${parts.count()} parts among ${parts.nodes()} places`;
console.log(`${count}, in an order the streets follow:`);
for (let k = 0; k < parts.count(); k++) {
  const inside = [...order].filter((v) => part[v] === k).map((v) => places[v]);
  console.log(`  ${k}: ${inside.join(", ")}`);
}
// each place is reached from its part's least place, and reaches it, by the fewest streets
const [outDepth, inDepth] = [parts.outDepth(), parts.inDepth()];
for (const name of ["the church", "the market"]) {
  const v = at.get(name);
  console.log(`  ${name}: ${outDepth[v]} from the square, ${inDepth[v]} back to it`);
}
// a way round, in the part of least number that has one, from its least place
const round = [...parts.cycle()].map((v) => places[v]);
console.log(`a way round: ${round.join(", ")}, and back`);
const bytes = parts.bytes();
console.log(`  ${bytes.length} bytes, digest ${parts.digest().slice(0, 16)}`);

// the checker reads the streets and the parts and nothing else
console.log(`  the parts checked: ${refusal(() => strongCheck(rows, parts))}`);
// the library's part and the harbour's swapped: no street joins them, so both orders hold
const lists = [parts.outParent(), outDepth, parts.inParent(), inDepth, parts.cycle()];
const swap = part.map((k) => (k === 2 ? 3 : k === 3 ? 2 : k));
const other = StrongComponents.fromParts(swap, ...lists);
console.log(`  the harbour before the library: ${refusal(() => strongCheck(rows, other))}`);
// the station's part and the square's swapped: the street between them runs backwards
const back = part.map((k) => (k === 0 ? 1 : k === 1 ? 0 : k));
const wrong = StrongComponents.fromParts(back, ...lists);
console.log(`  the square before the station: ${refusal(() => strongCheck(rows, wrong))}`);

// refused: lists of unequal lengths, and a part numbered past the places
const short = () => StrongComponents.fromParts(part.slice(1), ...lists);
console.log(`a place left out: ${refusal(short)}`);
const past = part.map((k, v) => (v === 0 ? 8 : k));
console.log(`a part numbered 8: ${refusal(() => StrongComponents.fromParts(past, ...lists))}`);
for (const v of [rows, parts, other, wrong]) v.free();

import { ground } from "@fastwsp/fastwsp";
const { Space, Meeting, meet, verifyMeeting } = ground.vec;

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
// a meeting: disjoint, or scored with its shared slots, the least of them and the dot
const told = (m) => {
  if (m.isDisjoint) return "disjoint, nothing scored";
  return `scored, ${m.shared} slots shared, the first ${m.first}, dot ${m.dot}`;
};

// a space declared: 1,024 slots, each word hashed to one by FNV-1a, unsigned, and every
// coordinate a count; its text is six lines, and its digest names it
const space = new Space(1024, "counts", "fnv1a64");
const lines = space.text().trimEnd().split("\n").slice(1);
console.log(`the space: ${lines.join(", ")}`);
console.log(`  ${space.bytes().length} bytes, digest ${space.digest().slice(0, 16)}`);
// three notices of the parish magazine, each counted by the space itself
const [sale, hall, choir] = [
  "the jumble sale opens at ten in the village hall",
  "bring your jumble to the hall before the sale on saturday",
  "choir practice tonight",
].map((notice) => space.counts(notice.split(" ")));
const met = meet(space, sale, space, hall);
console.log(`the sale and the hall: ${told(met)}`);
console.log(`the sale and the choir: ${told(meet(space, sale, space, choir))}`);
// the meeting checked from the two spaces and rows alone, and one said to have a dot of
// 8 found
const check = (m) => verdict(verifyMeeting(space, sale, space, hall, m));
console.log(`  the sale and the hall checked: ${check(met)}`);
console.log(`  a dot of 8: ${check(new Meeting(space.digest(), 4, met.first, 8))}`);
console.log(`  the meeting: ${met.bytes().length} bytes, digest ${met.digest().slice(0, 16)}`);

// a week's change in loaves at two shops and the inn, each day a slot handed in, not
// hashed: the baker's and the shop's share two days and cancel to a scored 0, which a
// dot product alone would not tell from the inn's, which shares none
const week = new Space(7, "counts", "none");
const [baker, shop, inn] = [[[2, 1], [4, 1]], [[2, 1], [4, -1]], [[0, 3]]];
console.log(`the baker and the shop: ${told(meet(week, baker, week, shop))}`);
console.log(`the baker and the inn: ${told(meet(week, baker, week, inn))}`);

// refused: a notice counted in a space of 512 slots, whose numbers would still multiply; a
// count asked of the week, which hashes nothing; and days out of order
const half = new Space(512, "counts", "fnv1a64");
const choir512 = half.counts("choir practice tonight".split(" "));
console.log(`512 slots: ${refusal(() => meet(space, sale, half, choir512))}`);
console.log(`counted by the week: ${refusal(() => week.counts(["bread"]))}`);
console.log(`days out of order: ${refusal(() => meet(week, [[4, 1], [2, 1]], week, shop))}`);

import { ground } from "@fastwsp/fastwsp";
const { Bits } = ground.bits;

// 200 documents, and those that hold each of three words: every third, every fifth, and ten others
const every = (step) => Array.from({ length: Math.ceil(200 / step) }, (_, i) => i * step);
const holds = [["tide", new Bits(200, every(3))], ["moon", new Bits(200, every(5))],
               ["salt", new Bits(200, [15, 30, 45, 60, 90, 120, 150, 165, 180, 199])]];
const alive = Bits.full(200);
console.log(`${alive.count} documents in play, held as ${alive.words.length} words of 64 bits`);
for (const [word, has] of holds) {
  // counted without building the set, then the set narrowed in place, allocating nothing
  console.log(`${word}: in ${has.count} documents, ${alive.intersectionCount(has)} of them still in play`);
  alive.intersectWith(has);
}
console.log(`in play after all three: [${[...alive.members].join(", ")}]`);
const [tide, moon] = [holds[0][1], holds[1][1]];
console.log(`tide or moon: ${tide.union(moon).count}; tide and not moon: ${tide.difference(moon).count}`);

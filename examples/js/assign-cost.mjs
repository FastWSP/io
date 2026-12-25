import { ground } from "@fastwsp/fastwsp";
const { Assignment, cheapest, cheapestBytes, cheapestDigest, verifyCheapest } = ground.assign;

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

// the bakery's three vans and three rounds, and the minutes past eight at which each van
// would finish each round, row by row: the least total, one round a van
const vans = ["the old van", "the new van", "the small van"];
const rounds = ["the village", "the farms", "the town"];
const minutes = [4, 1, 3, 2, 0, 5, 3, 2, 2];
// an assignment as its pairs, each van on a round
const told = (a, names) => a.map((r, v) => `${vans[v]} to ${names[r]}`).join(", ");
const [, best] = cheapest(3, minutes);
console.log(`the rounds: ${told(best.columns, rounds)}; ${best.total} minutes`);
// a price for each van and each round: on every cell the two sum to at most its minutes,
// and to exactly them where chosen, so no assignment totals less than all the prices
const whole = [...best.rowPrices, ...best.columnPrices].reduce((s, p) => s + p, 0n);
const [byVan, byRound] = [best.rowPrices.join(" "), best.columnPrices.join(" ")];
console.log(`  prices: vans ${byVan}, rounds ${byRound}, in all ${whole}`);
const size = `${best.bytes().length} bytes, digest ${best.digest().slice(0, 16)}`;
console.log(`  the only one, the vans in the order ${best.order.join(" ")}; ${size}`);
// the small van barred from the farms, a cell no answer uses: the same answer
const barred = cheapest(3, [4, 1, 3, 2, 0, 5, 3, null, 2]);
const same = cheapestDigest(barred) === best.digest();
console.log(`  the small van barred from the farms, the same: ${same}`);

// on Sunday two vans and two rounds, the village and the farms, and either way 4 minutes:
// the least in order is given, and the second beside it
const [, sunday] = cheapest(2, [1, 2, 2, 3]);
console.log(`on Sunday: ${told(sunday.columns, rounds)}; ${sunday.total} minutes`);
console.log(`  as cheap: ${told(sunday.second, rounds)}`);
// the town road closed to every van: two rounds can be served, and the cover says why
const closed = cheapest(3, [4, 1, null, 2, 0, null, 3, 2, null]);
const [kind, short] = closed;
const served = short.pairs.map(([v, r]) => `${vans[v]} to ${rounds[r]}`).join(", ");
console.log(`the town road closed: ${kind}, ${short.size} served: ${served}`);
const by = short.coverRight.map((r) => rounds[r]).join(" and ");
const [many, name] = [cheapestBytes(closed).length, cheapestDigest(closed).slice(0, 16)];
console.log(`  ${by} hold every open cell; ${many} bytes, digest ${name}`);

// the checker reads the minutes and the answer alone, and finds a total said to be 6 and
// prices that sum past a cell's minutes
const check = (a) => verdict(verifyCheapest(3, minutes, ["found", a]));
const { columns, rowPrices, columnPrices, order } = best;
console.log(`  the rounds checked: ${check(best)}`);
const six = new Assignment(columns, 6n, rowPrices, columnPrices, order, undefined);
console.log(`  said to take 6 minutes: ${check(six)}`);
const flat = [0n, 0n, 0n];
const nought = new Assignment(columns, best.total, flat, columnPrices, order, undefined);
console.log(`  the new van priced 0: ${check(nought)}`);

// refused: a table one cell short, minutes past 2^100, and more vans than a side may hold
console.log(`8 cells: ${refusal(() => cheapest(3, minutes.slice(1)))}`);
console.log(`2^100 + 1 minutes: ${refusal(() => cheapest(1, [2n ** 100n + 1n]))}`);
console.log(`1025 vans: ${refusal(() => cheapest(1025, []))}`);

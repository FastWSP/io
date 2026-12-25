import { make } from "@fastwsp/fastwsp";
const { Context, Listing, concepts, nextIntent, verifyListing } = make.concept;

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

// the market: four stalls and what each sells, the goods numbered bread 0, cakes 1, eggs
// 2, milk 3 and cheese 4
const goods = ["bread", "cakes", "eggs", "milk", "cheese"];
const stalls = ["the baker", "the farm", "the dairy", "the corner shop"];
const market = new Context(5, [[0, 1], [2, 3, 4], [3, 4], [0, 2, 3]]);
// a set of goods in words
const named = (set) => (set.length === 5 ? "everything" : set.map((g) => goods[g]).join(", "));
const sold = (set) => (set.length ? named(set) : "nothing");
// every group: all the stalls that sell some goods, named by everything they share
const all = concepts(market, undefined, 100);
console.log(`the market: ${all.length} groups, every one: ${all.whole}`);
for (const set of all.intents) {
  const by = market.extent(set).map((s) => stalls[s]).join(", ");
  console.log(`  ${sold(set)}: ${by || "no stall"}`);
}
console.log(`  ${all.bytes().length} bytes, digest ${all.digest().slice(0, 16)}`);

// the group after any set of goods, a group or not; none after everything
const next = (set) => sold(nextIntent(market, set) ?? []);
console.log(`after eggs and milk: ${next([2, 3])}; after cheese alone: ${next([4])}`);
const end = nextIntent(market, [0, 1, 2, 3, 4]) === undefined;
console.log(`after everything, none follows: ${end}`);
// three groups, then six more on from the last: the same groups
const three = concepts(market, undefined, 3);
const more = concepts(market, three.last, 6);
const twice = [...three.intents, ...more.intents].map(named).join();
const same = twice === all.intents.map(named).join();
console.log(`three, then six more: the same groups: ${same}, ended: ${more.ended}`);

// the checker reads the table and the listing alone, and finds a group left out and a set
// that is not a group
const check = (listing) => verdict(verifyListing(market, listing));
console.log(`  the groups checked: ${check(all)}`);
const left = all.intents.filter((set) => named(set) !== "milk");
console.log(`  milk left out: ${check(new Listing(5, undefined, left))}`);
console.log(`  cakes alone as a group: ${check(new Listing(5, undefined, [[], [1]]))}`);

// refused: a sixth good, more goods than a table may have, and groups out of order
console.log(`a sixth good: ${refusal(() => new Context(5, [[0, 5]]))}`);
console.log(`1025 goods: ${refusal(() => new Context(1025, []))}`);
const back = [[2, 3], [3, 4], [3]];
console.log(`out of order: ${refusal(() => new Listing(5, undefined, back))}`);

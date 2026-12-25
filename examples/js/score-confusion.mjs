import { measure } from "@fastwsp/fastwsp";
const { Confusion, checkConfusion, confusion } = measure.score;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// a share is an exact fraction, or none where its denominator is 0, never 0
const share = (x) => (x === undefined ? "none" : x);

// a sorter at a recycling yard, checked against a person sorting the same items by hand:
// the classes are numbers from 0, and the names are the caller's
const names = ["paper", "glass", "tin", "foil", "card"];
const at = new Map(names.map((name, i) => [name, i]));
const labels = (words) => words.split(" ").map((w) => at.get(w));

// the morning's items and the afternoon's, each list in the order the items came
const truth = labels("paper paper glass tin foil paper glass tin tin foil paper glass");
const given = labels("paper glass glass tin paper paper glass tin paper tin paper glass");
const morning = new Confusion(names.length);
const afternoon = confusion(truth.slice(6), given.slice(6), names.length);
morning.addAll(truth.slice(0, 6), given.slice(0, 6));
// a table of a stream cut anywhere is the merge of the tables of its parts
const day = confusion(truth, given, names.length);
morning.merge(afternoon);
console.log(`the morning merged with the afternoon is the day: ${morning.equals(day)}`);
// a row for each true class, a column for each class given: what agrees is the diagonal
console.log("true class, by the class given:");
console.log(" ".repeat(9) + names.map((name) => name.padStart(8)).join(""));
for (const [t, name] of names.entries()) {
  const row = names.map((_, g) => String(day.count(t, g)).padStart(8)).join("");
  console.log(`  ${name.padEnd(7)}${row}`);
}
// the share that agrees: with one class an item, it is precision, recall and F1 pooled
console.log(`${day.items} items, ${day.agreed} agreed: pooled ${share(day.pooled)}`);

// each class by its counts: precision is the share of the items given it that truly are
// it, recall the share of the items truly it that were given it, and F1 the items given it
// rightly over the mean of the two counts; a share is none where it has nothing to count
for (const [c, name] of names.entries()) {
  const k = day.class(c);
  const [precision, recall, f1] = [share(k.precision), share(k.recall), share(k.f1)];
  console.log(`  ${name}: precision ${precision}, recall ${recall}, F1 ${f1}`);
  k.free();
}
// a mean over the classes, both ways: over those where the share is defined, and over
// all of them, a share that is none counted as 0
for (const [label, mean] of [["precision", day.meanPrecision()], ["F1", day.meanF1()]]) {
  const ways = `over those ${share(mean.overDefined)}, over all ${share(mean.overAll)}`;
  console.log(`mean ${label}, defined for ${mean.defined} of ${mean.classes}: ${ways}`);
  mean.free();
}

// the table has one form in bytes, ledger fields with a cell for each count above 0
const data = day.bytes();
const read = Confusion.read(data);
const back = read.equals(day);
const [size, short] = [data.length, day.digest().slice(0, 16)];
console.log(`${size} bytes, digest ${short}, read back the same: ${back}`);
// the checker takes each item out of a copy of the claimed cells and builds no table
const checked = checkConfusion(truth, given, day);
const swapped = checkConfusion(given, truth, day);
console.log(`checked: ${checked}; with the two lists swapped: ${swapped}`);
// a class is a number below the table's, and a refused call changes nothing
console.log(`a sixth class: ${refusal(() => day.add(names.length, 0))}`);
console.log(`  still ${day.items} items`);
for (const value of [morning, afternoon, day, read]) value.free();

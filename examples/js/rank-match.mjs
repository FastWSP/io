import { ground, measure } from "@fastwsp/fastwsp";
const { Rule, Decision } = ground.pick;
const { Collection, Match, bestMatch, matchTerms, matchSlack, verifyMatch } = measure.rank;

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

// a village library's shelf of six books, each by the words of its blurb, as numbers
const words = ["garden", "roses", "pruning", "bees", "honey", "jam", "bread", "oven"];
const books = [[0, 1, 2], [3, 4, 0], [1, 0, 5], [6, 7], [0, 3], [5, 4, 7]];
const shelf = new Collection();
for (const book of books) shelf.add(book);
// BM25 of Robertson & Zaragoza at k1 = 6/5 and b = 3/4, logarithms at 16 binary places; a
// best match must score above 0, and the margin is 0
const [k1, b, places, rule] = ["6/5", "3/4", 16, new Rule(0, 0)];
const ask = (query) => query.map((t) => words[t]).join(" ");
const told = (m) => {
  const d = m.decision, tied = d.tied.length ? ` ${d.tied.join(" and ")}` : "";
  return `${d.verdict}${tied}, slack ${m.slack}, best ${d.best}`;
};

// a reader asks for roses and pruning: one book is ahead by more than the slack
const roses = bestMatch(shelf, [1, 2], books, k1, b, places, rule);
console.log(`${ask([1, 2])}: ${told(roses)}`);
const carried = roses.carried[0].map(([t, sum]) => `${words[t]} ${sum}`).join(", ");
console.log(`  book ${roses.decision.tied[0]} carried ${carried}`);
// garden is in four books of six: BM25 weighs it below 0 and takes score from the books
// that hold it; the match floors each term's part at 0, so it adds nothing
const both = [1, 0];
const weighed = books.map((book) => shelf.bm25(both, book, k1, b, places)).join(", ");
console.log(`${ask(both)}, BM25: ${weighed}`);
const floored = books.map((book) => {
  const sums = matchTerms(shelf, both, book, k1, b, places);
  return sums.reduce((total, [, sum]) => total + BigInt(sum), 0n).toString();
});
const withGarden = bestMatch(shelf, both, books, k1, b, places, rule);
console.log(`  the match: ${floored.join(", ")}; ${told(withGarden)}`);
// jam is in two books alike in length: they tie, and the match never picks between them
const jam = bestMatch(shelf, [5], books, k1, b, places, rule);
console.log(`${ask([5])}: ${told(jam)}`);
// garden alone can add nothing: no book scores above 0, and there is no match; nor does it
// widen the slack, 3 for every word of the query that can add
const garden = bestMatch(shelf, [0], books, k1, b, places, rule);
console.log(`${ask([0])}: ${told(garden)}`);
console.log(`the slack of ${ask([1, 2, 0])}: ${matchSlack(shelf, [1, 2, 0])}`);

// the match is its own certificate: its text, its bytes and its SHA-256
const lines = roses.text().trimEnd().split("\n");
console.log(`its text: ${lines.slice(0, 2).join("; ")}; ... ${lines.slice(-1)}`);
const named = `${roses.bytes().length} bytes, digest ${roses.digest().slice(0, 16)}`;
console.log(named);
// the checker reads the shelf's counts and computes it again, calling nothing of the match
const check = (m) => verdict(verifyMatch(shelf, [1, 2], books, k1, b, places, rule, m));
console.log(`the match: ${check(roses)}`);
// the same decision with one sum a unit higher than the book carried
const [first, second] = roses.carried[0];
const raised = [[first, [second[0], (BigInt(second[1]) + 1n).toString()]]];
const forged = new Match(roses.slack, roses.decision, raised);
console.log(`a sum a unit high: ${check(forged)}`);

// refused, as BM25 refuses: a k1 below 0, and more than 48 binary places
console.log(`k1 below 0: ${refusal(() => bestMatch(shelf, [1], books, -1, b, places, rule))}`);
console.log(`49 places: ${refusal(() => bestMatch(shelf, [1], books, k1, b, 49, rule))}`);
for (const value of [roses, withGarden, jam, garden, forged, shelf, rule]) value.free();

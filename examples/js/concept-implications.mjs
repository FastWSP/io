import { make } from "@fastwsp/fastwsp";
const { Basis, Context, concepts, implications, verifyBasis } = make.concept;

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

// the village's walks and what each passes, the things numbered a stream 0, a wood 1, a
// hill 2, a pub 3 and a view 4: the mill walk, the brook walk, the beacon walk, the ridge
// walk and the long walk, which passes them all
const things = ["a stream", "a wood", "a hill", "a pub", "a view"];
const walks = new Context(5, [[0, 1, 3], [0, 1], [2, 4], [1, 2, 4], [0, 1, 2, 3, 4]]);
// a set of things in words
const named = (set) =>
  set.length === 5 ? "everything" : set.map((t) => things[t]).join(" and ");
// the fewest rules from which every rule that holds of the walks follows
const rules = implications(walks, 100);
console.log(`the walks: ${rules.length} rules, the fewest that give every other`);
for (const [premise, more] of rules.rules) {
  console.log(`  ${named(premise)} gives ${named(more)}`);
}
console.log(`  ${rules.bytes().length} bytes, digest ${rules.digest().slice(0, 16)}`);
// what the rules make of a set, and what every walk that passes it shares: the same
for (const set of [[0], [3], [0, 2]]) {
  const [made, shared] = [named(rules.closure(set)), named(walks.closure(set))];
  console.log(`from ${named(set)}: ${made}; the walks agree: ${made === shared}`);
}

// the checker reads the table, its every group and the rules alone, and finds a rule left
// out and a rule that does not hold
const every = concepts(walks, undefined, 100);
const check = (basis) => verdict(verifyBasis(walks, every, basis));
console.log(`  the rules checked: ${check(rules)}`);
console.log(`  the first rule left out: ${check(new Basis(5, rules.rules.slice(1)))}`);
const pub = rules.rules.map(([p, more]) => [p, named(p) === "a stream" ? [1, 3] : more]);
console.log(`  a stream said to give a pub: ${check(new Basis(5, pub))}`);

// refused: a budget smaller than the sets the walk meets, a rule that gives what it holds,
// and a rule that gives nothing
console.log(`a budget of 11, one short: ${refusal(() => implications(walks, 11))}`);
console.log(`a hill gives a hill: ${refusal(() => new Basis(5, [[[2], [2]]]))}`);
console.log(`a hill gives nothing: ${refusal(() => new Basis(5, [[[2], []]]))}`);

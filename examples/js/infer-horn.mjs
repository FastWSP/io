import { know } from "@fastwsp/fastwsp";
const { HornClosure, HornRules, hornCheck, hornClosure } = know.infer;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// what a kitchen can make tonight: the atoms are numbers, and the names are the caller's
const names = ["flour", "water", "yeast", "oven", "dough", "bread", "toast"];
names.push("eggs", "cake", "starter");
const at = new Map(names.map((name, i) => [name, i]));
// a rule: if every atom of the body follows, the head follows; a fact has an empty body
const rule = (head, ...body) => [body.map((b) => at.get(b)), at.get(head)];

// four facts; dough by one rule, handed in twice and once with an atom repeated; bread by
// two; a cake that needs eggs; a starter that is fed from itself; and toast, last
const given = [
  rule("flour"), rule("water"), rule("yeast"), rule("oven"),
  rule("dough", "water", "flour"), rule("dough", "flour", "water", "flour"),
  rule("bread", "dough", "yeast", "oven"), rule("bread", "dough", "oven"),
  rule("cake", "eggs", "flour", "oven"), rule("starter", "flour", "water", "starter"),
  rule("toast", "bread"),
];
const rules = new HornRules(names.length, given);
// one form: each body ascending, the rules ascending by head and then body, no repeats, so
// the order they are handed in changes nothing, to the byte; a rule's index is its place
const again = new HornRules(names.length, [...given].reverse());
const same = again.digest() === rules.digest();
const [handed, formed] = [given.length, rules.len()];
console.log(`${handed} rules handed in, ${formed} in one form; in reverse the same: ${same}`);

// a rule written with the names: its head, and the body it follows from
const written = (index) => {
  const [body, head] = rules.rule(index);
  return names[head] + (body.length ? " from " + body.map((b) => names[b]).join(", ") : "");
};
for (let index = 0; index < rules.len(); index++) console.log(`  ${index}: ${written(index)}`);

// what follows, a round at a time: round 1 the facts, and each round every head whose
// body is in the rounds before it; an atom's stage is its round, and its reason the
// least rule that gives it there
const closure = hornClosure(rules);
const entry = (a) => `${names[a]} ${closure.stage(a)} by ${closure.reason(a)}`;
const told = closure.derived().map(entry);
console.log(`what follows, each at its stage by its reason:\n  ${told.join(", ")}`);
// the atoms that follow are closed under the rules: that is why no other atom follows, and
// a rule whose body holds its own head gives it only once it follows by another
const left = names.filter((_, a) => !closure.follows(a)).join(", ");
console.log(`what does not: ${left}`);
// a derivation: the reason of the atom and of every atom it rests on, by stage
const steps = closure.derivation(rules, at.get("toast")).join(" ");
console.log(`toast is derived by the rules ${steps}`);

// the check reads the rules and a closure, never makes one, and accepts one closure alone
console.log(`checked: ${refusal(() => hornCheck(rules, closure))}`);
const fewer = new HornRules(names.length, given.slice(0, -1));
const short = hornClosure(fewer);
console.log(`without the toast rule:\n  ${refusal(() => hornCheck(rules, short))}`);
// more rules lose no atom and raise no stage: with eggs bought, the cake follows too
const bought = new HornRules(names.length, [...given, rule("eggs")]);
const more = hornClosure(bought);
const stays = (a) => more.follows(a) && more.stage(a) <= closure.stage(a);
const kept = closure.derived().every(stays);
const cake = more.stage(at.get("cake"));
console.log(`with eggs bought: cake at stage ${cake}; no atom lost, no stage raised: ${kept}`);

// each value has one form in bytes: a header line, then 4-byte numbers, little-endian
const data = closure.bytes();
const read = HornClosure.read(data);
const back = read.digest() === closure.digest();
const [size, bytes] = [rules.bytes().length, data.length];
console.log(`rules ${size} bytes, closure ${bytes}, read back the same: ${back}`);
console.log(`  digests ${rules.digest().slice(0, 16)} and ${closure.digest().slice(0, 16)}`);
// an atom past the last is refused, a head or a body atom alike
console.log(`a body atom 10: ${refusal(() => new HornRules(names.length, [[[10], 0]]))}`);
for (const value of [rules, again, closure, fewer, short, bought, more, read]) value.free();

import { ground } from "@fastwsp/fastwsp";
const { Names } = ground.scan;
const { Store, merge, verifyMerge, verify, findingsBytes, findingsDigest } = ground.fact;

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
const encode = (text) => new TextEncoder().encode(text);
const decode = (bytes) => new TextDecoder().decode(bytes);

// two walkers' notes on the trees of a village green, over one table of names: a tree,
// what is said of it, a value, who said it and how sure they were, or that it is denied
const words = ["oak", "ash", "elm", "nest", "planted", "owl", "crow", "Ann", "Ben"];
const names = new Names(words.map(encode), 64);
const no = (word) => names.number(encode(word));
const word = (n) => decode(names.name(n));
const note = (tree, said, value, by, sure, denied = false) => ({
  subject: no(tree),
  relation: no(said),
  kind: typeof value === "number" ? "whole" : "name",
  value: typeof value === "number" ? value : no(value),
  denied,
  source: no(by),
  sureness: sure,
});
const told = (f) => {
  const value = f.kind === "whole" ? f.value : word(f.value);
  const say = f.denied ? "no " : "";
  const [subject, relation, source] = [word(f.subject), word(f.relation), word(f.source)];
  return `${subject} ${say}${relation} ${value}, ${source} ${f.sureness}`;
};
const store = (notes, limit) => {
  const s = new Store(names, [no("planted")], limit);
  for (const f of notes) s.insert(f);
  return s;
};

// Ann's notebook and Ben's: each tree was planted in one year, so planted is a relation
// allowed one value a tree
const annNotes = [
  note("oak", "planted", 1890, "Ann", "3/4"),
  note("ash", "nest", "owl", "Ann", "1"),
  note("elm", "nest", "crow", "Ann", "2/3"),
  note("oak", "nest", "crow", "Ann", "1/2", true),
];
const benNotes = [
  note("oak", "planted", 1902, "Ben", "1/2"),
  note("ash", "nest", "owl", "Ben", "2/3", true),
  note("elm", "nest", "crow", "Ben", "1"),
  note("oak", "nest", "crow", "Ben", "1/3", true),
];
const [ann, ben] = [store(annNotes, 4), store(benNotes, 8)];
// joined, every note of both is kept as it was, and the larger limit is the join's; the
// join is the same either way round, and a notebook joined with itself is itself
const both = merge(ann, ben), turned = merge(ben, ann), twice = merge(ann, ann);
const sizes = [ann.len(), ben.len(), both.len()];
console.log(`${sizes[0]} and ${sizes[1]} notes joined: ${sizes[2]}, at most ${both.limit()}`);
const same = `either way round ${turned.equals(both)}, with itself ${twice.equals(ann)}`;
console.log(`${same}, digest ${both.digest().slice(0, 16)}`);
// nothing is overwritten: both years of the oak stand
const oak = both.range(no("oak"), no("planted"));
for (let i = oak.from; i < oak.to; i++) console.log(`  ${told(both.get(i))}`);

// what the join finds, each with its two witnesses: the same said by two walkers, a note
// beside its denial, and two years for one tree
for (const found of ["agrees", "denied", "two_values"]) {
  const list = both.findings(found, 0, 10);
  console.log(`${found}: ${both.count(found)}`);
  for (const f of list) console.log(`  ${told(f.first)} / ${told(f.second)}`);
}
// a list of findings has its bytes, a line filled to 8 and 184 bytes a finding
const agrees = both.findings("agrees", 0, 10);
const digest = findingsDigest(agrees);
const listed = `${findingsBytes(agrees).length} bytes, digest ${digest.slice(0, 16)}`;
console.log(`the agreements as a list: ${listed}`);

// the checkers trust no join and no finding: a join that lost Ben's elm, and the
// agreements without their first, are refused; a recount past its budget is not made
console.log(`the join: ${verdict(verifyMerge(ann, ben, both))}`);
const lost = store([...annNotes, ...benNotes.filter((_, i) => i !== 2)], 8);
console.log(`a join without Ben's elm: ${verdict(verifyMerge(ann, ben, lost))}`);
console.log(`the agreements: ${verdict(verify(both, "agrees", agrees, 100))}`);
const short = verify(both, "agrees", agrees.slice(1), 100);
console.log(`one agreement missing: ${verdict(short)}`);
console.log(`a budget of 2: ${refusal(() => verify(both, "agrees", agrees, 2))}`);

// refused: two notebooks over two tables, and a join of more notes than either may hold
const other = new Names(["oak", "ash"].map(encode), 16);
const elsewhere = new Store(other, [], 4);
console.log(`another table: ${refusal(() => merge(ann, elsewhere))}`);
const small = store(benNotes.slice(0, 1), 4);
const full = store(annNotes, 4);
console.log(`five notes in four: ${refusal(() => merge(full, small))}`);
const made = [ann, ben, both, turned, twice, lost, elsewhere, small, full];
for (const value of [...made, names, other]) value.free();

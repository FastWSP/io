import { ground } from "@fastwsp/fastwsp";
const { Names } = ground.scan;
const { Store } = ground.fact;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
const encode = (text) => new TextEncoder().encode(text);
const decode = (bytes) => new TextDecoder().decode(bytes);

// a walker's notes on the trees of a village green: a tree, what is said of it, a value,
// who said it and how sure they were, or that it is denied; the words are names of one
// table, numbered in byte order, and a note holds only their numbers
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

// Ann's notes in the order she walked; a tree was planted in one year, so planted is a
// relation allowed one value a tree, and the store holds at most 5 notes
const notes = [
  note("oak", "planted", 1890, "Ann", "3/4"),
  note("ash", "nest", "owl", "Ann", "1"),
  note("elm", "nest", "crow", "Ann", "2/3"),
  note("oak", "nest", "crow", "Ann", "1/2", true),
  note("ash", "planted", 1902, "Ann", "1/2"),
];
const ann = new Store(names, [no("planted")], 5);
const added = notes.map((f) => ann.insert(f));
const again = ann.insert(notes[2]);
console.log(`${ann.len()} notes, each new: ${added.join(" ")}; again: ${again}`);
// held in one order, whatever the order they came in: by tree, what is said, the value, a
// name before a year, denial and who said it, each by its number, and last the sureness:
// its numerator, then its denominator, in lowest terms
console.log("in the store's order:");
for (let i = 0; i < ann.len(); i++) console.log(`  ${i} ${told(ann.get(i))}`);
const oak = ann.range(no("oak")), planted = ann.range(no("oak"), no("planted"));
const [from, to] = [oak.from, oak.to - 1];
console.log(`the oak: places ${from} to ${to}; its planting: place ${planted.from}`);
// a note is all of its parts: the same with another sureness is another note
const surer = { ...notes[2], sureness: "1" };
console.log(`held: ${ann.contains(notes[2])}; sure of it: ${ann.contains(surer)}`);

// the bytes: a line filled to a multiple of 8, the table's digest and count, the single
// relation, then 88 bytes a note; the same notes in another order, the same bytes
const data = ann.bytes();
const head = decode(data.slice(0, 9));
console.log(`${data.length} bytes, "${head}", digest ${ann.digest().slice(0, 16)}`);
const back = new Store(names, [no("planted")], 5);
for (const f of [...notes].reverse()) back.insert(f);
console.log(`walked the other way: ${back.digest() === ann.digest()}`);
const read = Store.read(data, names, 5);
console.log(`read back: ${read.equals(ann)}`);

// refused: a tree no name of the table numbers, a sureness above 1, a sixth new note in a
// store of 5, and the bytes read over another table
const pine = { ...notes[0], subject: names.len() };
console.log(`a tree with no name: ${refusal(() => ann.insert(pine))}`);
const sure = { ...notes[1], source: no("Ben"), sureness: "3/2" };
console.log(`sure beyond certain: ${refusal(() => ann.insert(sure))}`);
const sixth = note("elm", "planted", 1875, "Ann", "1/4");
console.log(`a sixth note: ${refusal(() => ann.insert(sixth))}; still ${ann.len()}`);
const other = new Names(["oak", "ash"].map(encode), 16);
console.log(`another table: ${refusal(() => Store.read(data, other, 5))}`);
for (const value of [ann, back, read, names, other]) value.free();

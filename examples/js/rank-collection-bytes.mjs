import { measure } from "@fastwsp/fastwsp";
const { Collection, collectionBytes, collectionDigest, collectionRead } = measure.rank;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// the collection of some documents, added one at a time
const fold = (documents) => {
  const collection = new Collection();
  for (const document of documents) collection.add(document);
  return collection;
};
// a ledger field: a name, a space, its value's length in bytes, a line feed, the value
// and a line feed (every value here is ASCII, a byte a character)
const field = (name, value) => `${name} ${value.length}\n${value}\n`;

// a small bookshop's books on two shelves, each the terms of its blurb by their index in
// this list, a term again for each time it occurs
const terms = ["sea", "ship", "storm", "garden", "rose", "bee"];
const upper = [[0, 1, 0], [1, 2, 1], [2, 0, 2]];
const lower = [[3, 4, 4], [5, 3, 5], [0, 3, 3]];
const named = terms.map((term, index) => `${index} ${term}`).join(", ");
console.log(`terms ${named}`);

// each shelf is counted where it stands and its counts written, to be carried
const upperCounts = fold(upper);
const lowerCounts = fold(lower);
const upperBytes = collectionBytes(upperCounts);
const lowerBytes = collectionBytes(lowerCounts);
// where the two meet, each is read and the two merged
const met = collectionRead(upperBytes);
const lowerRead = collectionRead(lowerBytes);
met.merge(lowerRead);
const sizes = `${upperBytes.length} and ${lowerBytes.length} bytes`;
console.log(`the two shelves' counts, written in ${sizes}, read and merged where they meet`);
// the digest is the SHA-256 of the bytes: the six books counted in one piece have the same
const digest = collectionDigest(met);
const whole = fold([...upper, ...lower]);
const same = collectionDigest(whole) === digest;
console.log(`digest ${digest.slice(0, 16)}, the six counted in one piece the same: ${same}`);

// the record's fields: record collection; documents; length; then one term a term held,
// ascending by its index, as <index> <documents that contain it>
const data = collectionBytes(met);
const text = new TextDecoder().decode(data);
// no value here holds a line feed, so the lines pair up: name and length, value
const lines = text.split("\n");
console.log(`the record, ${data.length} bytes, a field a line, a line feed written \\n:`);
for (let i = 0; i + 1 < lines.length; i += 2) {
  console.log(`  ${lines[i]}\\n${lines[i + 1]}\\n`);
}

// read trusts none of the bytes: a term in more documents than there are is refused
const utf8 = new TextEncoder();
const forged = utf8.encode(text.replace(field("term", "1 2"), field("term", "1 7")));
const inSeven = refusal(() => collectionRead(forged));
console.log(`ship in 7 of the 6 books: ${inSeven}`);
// a value read is safe to go on with: at 2^64 - 1 documents and length, the most a count
// holds, one more document is refused as an overflow, and nothing is counted
const most = String(2n ** 64n - 1n);
const counts = field("documents", most) + field("length", most);
const full = collectionRead(utf8.encode(field("record", "collection") + counts));
const before = collectionDigest(full);
const more = refusal(() => full.add([0]));
const unchanged = collectionDigest(full) === before;
console.log(`${most} documents and one more: ${more}; unchanged: ${unchanged}`);
for (const value of [upperCounts, lowerCounts, met, lowerRead, whole, full]) value.free();

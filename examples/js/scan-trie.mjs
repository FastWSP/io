import { ground } from "@fastwsp/fastwsp";
const { Names } = ground.scan;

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
// the u64 written little-endian at a place in some bytes
const le = (data, at) => new DataView(data.buffer, data.byteOffset).getBigUint64(at, true);

// the stops of a village bus in the order it calls at them, in ASCII so that a character
// is a byte, as the names of a table that may hold at most 32 nodes
const stops = ["Station", "Station Road", "Market", "Mill Lane", "Mill", "Millbrook"];
const encoded = stops.map(encode);
const table = new Names(encoded, 32);
// a node for the root and one for every distinct prefix of a stop that is not empty
const prefixes = new Set();
for (const stop of stops) {
  for (let end = 1; end <= stop.length; end++) prefixes.add(stop.slice(0, end));
}
const sizes = `${table.len()} stops in ${table.nodes()} nodes`;
console.log(`${sizes}: the root and ${prefixes.size} other prefixes`);
// numbered from 0 in increasing byte order, a name before every longer name it begins: a
// space is byte 32, below every letter, so Mill Lane comes before Millbrook
const names = Array.from({ length: table.len() }, (_, i) => `${i} ${decode(table.name(i))}`);
const byNumber = names.join(", ");
console.log(`by number: ${byNumber}`);
// number is the inverse of name, whatever order the stops came in
const asGiven = stops.map((stop) => `${stop} ${table.number(encode(stop))}`).join(", ");
console.log(`as given: ${asGiven}`);
// none where there is no answer: no stop is numbered 6; Mil begins three but is not one
const name = table.name(6);
const six = name === undefined ? "none" : decode(name);
const number = table.number(encode("Mil"));
const mil = number === undefined ? "none" : number;
console.log(`the stop numbered 6: ${six}; the number of Mil: ${mil}`);

// the longest stop that begins a text: of Station and Station Road, the longer; Mill, for
// Millpond Farm, since a name is bytes and not a word; and none for Mile End
console.log("the longest stop that begins each text:");
for (const text of ["Station Road North", "Millpond Farm", "Mile End"]) {
  const longest = table.longestPrefix(encode(text));
  const stop = longest === undefined ? "none" : `${longest} ${decode(table.name(longest))}`;
  console.log(`  ${text}: ${stop}`);
}

// its bytes: a head line of the count and the tail's length, padded with spaces so that it
// and its line feed fill a multiple of 8 bytes; two u64 a name, how many leading bytes it
// shares with the name before and how many more it has; then the tail, those further
// bytes in order, one for each node but the root
const data = table.bytes();
const head = data.indexOf("\n".charCodeAt(0)) + 1;
const line = decode(data.subarray(0, head - 1));
const end = head + 16 * table.len();
const pairs = [];
for (let at = head; at < end; at += 16) pairs.push(`(${le(data, at)}, ${le(data, at + 8)})`);
const listed = pairs.join(", ");
const tail = decode(data.subarray(end));
const size = `${head} + 16 x ${table.len()} + ${tail.length} = ${data.length} bytes`;
console.log(`${size}: the head "${line}" and its line feed,`);
console.log(`  the pairs ${listed},`);
console.log(`  and the tail "${tail}"`);
// on the way back the bus calls at them in reverse: the same bytes, and so the same
// digest, their SHA-256; Names.read reads only what bytes() writes
const returning = new Names([...encoded].reverse(), 32);
const other = returning.bytes();
const sameBytes = other.length === data.length && other.every((b, i) => b === data[i]);
const digest = table.digest();
const sameDigest = returning.digest() === digest;
console.log(`on the way back, the same bytes: ${sameBytes}, the same digest: ${sameDigest}`);
const read = Names.read(data, 32);
const same = read.digest() === digest;
console.log(`digest ${digest.slice(0, 16)}, read back the same: ${same}`);

// refused before the table is made: a stop of no bytes, Station given twice, and room for
// 31 nodes, one fewer than they need
const empty = refusal(() => new Names([...encoded, encode("")], 32));
const twice = refusal(() => new Names([...encoded, encode("Station")], 32));
const fewer = refusal(() => new Names(encoded, 31));
console.log("a stop of no bytes, Station twice, and room for 31 nodes:");
for (const reason of [empty, twice, fewer]) console.log(`  ${reason}`);
for (const value of [table, returning, read]) value.free();

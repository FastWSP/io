import { ground } from "@fastwsp/fastwsp";
const { Matcher, Names, hitsBytes, hitsDigest, verify } = ground.scan;

// what the checker says of a list of hits: that it holds, or each reason it fails, a line each
const verdict = (reasons) => (reasons.length ? ["fails", ...reasons].join("\n  ") : "holds");
const encode = (text) => new TextEncoder().encode(text);
const decode = (bytes) => new TextDecoder().decode(bytes);

// a line of a recipe, in ASCII so that an offset counts bytes and characters alike
const line = "Cream the unsalted butter and brown sugar, then add flour and a pinch of salt";
const text = encode(line);
// the names, each as bytes, in a table that may hold at most 100 nodes: it numbers them,
// and a hit names one by its number
const given = ["butter", "brown sugar", "sugar", "flour", "salt"];
const names = new Names(given.map((name) => encode(name)), 100);
const named = (pattern) => decode(names.name(pattern));
// a hit written out: its start, its end and its name; and the names of a list of hits
const shown = (hit) => `[${hit.start}, ${hit.end}) ${named(hit.pattern)}`;
const which = (hits) => hits.map((hit) => named(hit.pattern)).join(", ") || "none";

// a name stands where the byte on each side of it, if there is one, is outside the class:
// under the class of the letters, sugar stands inside brown sugar and ends it; find gives
// them all under a budget of 10 hits, and would refuse a line that held more
const letters = encode("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ");
const matcher = new Matcher(names, letters);
const hits = matcher.find(text, 10);
console.log(`${hits.length} hits in the line, by their end and then their start:`);
for (const hit of hits) {
  const piece = line.slice(hit.start, hit.end);
  console.log(`  ${shown(hit)}: "${piece}"`);
}
// as bytes: the line "hits 5", a space and a line feed, then each hit's three numbers,
// 8 bytes each, little-endian; the digest is the SHA-256 of those bytes
const size = hitsBytes(hits).length;
const digest = hitsDigest(hits);
console.log(`8 + 24 x ${hits.length} = ${size} bytes, digest ${digest.slice(0, 16)}`);
// with no class every occurrence stands: one more, salt inside unsalted
const everywhere = new Matcher(names, new Uint8Array());
const anywhere = everywhere.find(text, 10);
const [first] = anywhere;
const between = `between "${line[first.start - 1]}" and "${line[first.end]}"`;
console.log(`with no class, ${anywhere.length} hits: the first, ${shown(first)}, ${between}`);

// the line in pieces of 32 bytes, the first cut inside brown sugar: under the class a hit
// is given by the push that reads the byte after it, or by the close
console.log("in pieces of 32 bytes, the state handed over as bytes after each:");
let state = matcher.start();
const joined = [];
for (let at = 0; at < text.length; at += 32) {
  const { hits: settled, read } = matcher.push(state, text.subarray(at, at + 32), 10);
  joined.push(...settled);
  // the head line, the matcher's digest and three numbers, 64 bytes; the longest end of
  // the line read that begins a name; then a byte for each of the last 12 symbols read,
  // one more than the longest name, brown sugar
  const data = matcher.stateBytes(state);
  state.free();
  state = matcher.readState(data);
  const [piece, carried] = [line.slice(at, at + read), decode(data.subarray(64, -12))];
  console.log(`  "${piece}": ${which(settled)}; the state carries "${carried}"`);
}
const closed = matcher.close(state);
const same = hitsDigest([...joined, ...closed]) === digest;
console.log(`the close gives ${which(closed)}; the hits joined, the same digest: ${same}`);

// a push stops before a byte whose hits would take its list past the budget, and says how
// many bytes it read: under a budget of 1, before the comma that settles two at once
const held = matcher.start();
const { hits: one, read } = matcher.push(held, text, 1);
console.log(`under a budget of 1: ${which(one)}, ${read} bytes read, before "${line[read]}"`);
// the most hits one byte can settle: under a budget of at least that a push reads a byte
const most = matcher.mostAtOnce();
const { hits: two, read: more } = matcher.push(held, text.subarray(read), most);
console.log(`under ${most}, the most one byte can settle: ${which(two)}, ${more} bytes more`);

// the checker trusts no matcher: it holds each hit against the text and the names, then
// counts the standing occurrences by a plain search
const found = verdict(verify(names, letters, text, hits));
console.log(`the hits found: ${found}`);
// without sugar, which ends brown sugar: each hit left is true; only the count fails
const dropped = [...hits.slice(0, 2), ...hits.slice(3)];
const short = verdict(verify(names, letters, text, dropped));
console.log(`without sugar: ${short}`);
// sugar, number 4 in byte order, where the text says flour: that hit fails on its own
const forged = [...hits];
forged[3] = { ...hits[3], pattern: names.number(encode("sugar")) };
const wrong = verdict(verify(names, letters, text, forged));
console.log(`sugar for flour: ${wrong}`);
for (const value of [names, matcher, everywhere, state, held]) value.free();

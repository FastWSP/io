import { ground } from "@fastwsp/fastwsp";
const { PunktFold, Splitter, punktFoldBytes, punktFoldDigest, punktFoldRead } = ground.lex;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// a fold takes only its full stop from these rules, their first terminator
const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\n" +
    "initials no\nlist-markers\napostrophes '\njoiners . ,",
);
// a small surgery's notes of one day, in ASCII, a text each: three by noon, then two more
const notes = [
  "Dr. Shaw saw Mrs. Hill at nine.",
  "Mrs. Hill went to St. Anne's for a scan.",
  "Dr. Shaw rang Dr. Rao at ten.",
  "Mr. Lee came in at two. Dr. Rao saw him.",
  "St. Anne's sent the scan back to Dr. Shaw.",
];
const [morning, afternoon] = [notes.slice(0, 3), notes.slice(3)];

// the front desk folds the morning's notes and writes the fold as its record: a field is
// a name, a space, its value's length in bytes, a line feed, the value and a line feed; no
// value here holds one, so each field is two lines, printed here on one, a line feed as \n
const desk = new PunktFold(splitter);
for (const note of morning) desk.add(note);
const record = punktFoldBytes(desk);
const text = new TextDecoder().decode(record);
const lines = text.split("\n");
const fields = (lines.length - 1) / 2;
console.log(`the morning's record: ${record.length} bytes in ${fields} fields, the first ten`);
// the six fields every Punkt fold has, then a type field for each type held, ascending
// by its word: its tokens with a full stop, those without, and the word, lower-cased
for (let i = 0; i < 20; i += 2) console.log(`  ${lines[i]}\\n${lines[i + 1]}\\n`);

// the office reads the record and adds the afternoon's notes: the digest is that of the
// day's fold made in one piece. The cut is between two add calls, never inside a text
const office = punktFoldRead(record);
for (const note of afternoon) office.add(note);
const day = new PunktFold(splitter);
for (const note of notes) day.add(note);
const digest = punktFoldDigest(day);
const same = punktFoldDigest(office) === digest;
console.log(`the day folded in one piece: digest ${digest.slice(0, 16)}`);
console.log(`read in the office and gone on with, the same: ${same}`);
// decided as any fold is, it learns dr and st, and not mrs or mr, which score under 3/10
const learnt = office.result().abbreviations.join(", ");
console.log(`learnt in the office: ${learnt}`);

// two parts, each written and read, merge to the digest of the whole
const later = new PunktFold(splitter);
for (const note of afternoon) later.add(note);
const merged = punktFoldRead(record);
const part = punktFoldRead(punktFoldBytes(later));
merged.merge(part);
const alike = punktFoldDigest(merged) === digest;
console.log(`the two parts' records read and merged, the same digest: ${alike}`);

// punktFoldRead trusts none of the bytes. Each forged record has one value changed for
// another of the same length, so that its fields still read
const forged = (from, to) => new TextEncoder().encode(text.replace(from, to));
// 6/20 is the threshold's number, not its one spelling: the fold read writes other bytes
const spelt = refusal(() => punktFoldRead(forged("3/10", "6/20")));
console.log(`the threshold written 6/20: ${spelt}`);
// one of dr's tokens with a full stop moved to those without: periods is then not the sum
// of the types' tokens with a full stop, and the refusal names it
const moved = refusal(() => punktFoldRead(forged("3 0 dr", "2 1 dr")));
console.log(`dr counted 2 times with a full stop and once without: ${moved}`);
for (const value of [splitter, desk, office, day, later, merged, part]) value.free();

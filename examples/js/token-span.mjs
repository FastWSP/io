import { ground } from "@fastwsp/fastwsp";
const { Splitter } = ground.lex;
const { Span, UnitIndex } = ground.span;
const { Tokens, checkWords, sentences, words } = ground.token;

// a splitter's rules: where a sentence ends, mr. an abbreviation, an apostrophe inside a
// word, and a full stop or a comma inside a number
const splitter = Splitter.read(
  "splitter\nterminators . ! ?\nclosers\nopeners\nabbreviations mr\ninitials no\n" +
    "list-markers\napostrophes '\njoiners . ,",
);
// a page of a garden diary in two paragraphs, a line ending inside a sentence
const page =
  "Frost came early, after 3 mild nights. Mr. Hale's dahlias\nwere lost by morning.\n\n" +
  "Next spring 🌱: café chairs out, and no talk of frost.";

// the words and the sentences of the page as pieces that tile it, counted in bytes of
// UTF-8; a word is labelled 1, a number 2, a gap 0, and a sentence carries its paragraph
const found = words(splitter, page);
const said = sentences(splitter, page);
const labelled = (tokens, label) => tokens.pieces().filter((p) => p.label === label).length;
const [word, number, gap] = [1, 2, 0].map((label) => labelled(found, label));
console.log(`${found.count} pieces: ${word} words, ${number} number, ${gap} gaps`);
const paragraphs = said.tokens().map((p) => p.label).join(" ");
console.log(`${said.tokens().length} sentences, in paragraphs ${paragraphs}`);

// a piece's text, cut from the page's bytes
const data = new TextEncoder().encode(page);
const text = (p) => new TextDecoder().decode(data.slice(p.start, p.end));
// each frost, where it stands, and the sentence that holds the byte it starts at
const isFrost = (p) => text(p).toLowerCase() === "frost";
const frosts = found.pieces().flatMap((p, i) => (isFrost(p) ? [i] : []));
for (const i of frosts) {
  const p = found.piece(i);
  const at = said.at(p.start);
  const nth = said.pieces().slice(0, at + 1).filter((s) => s.label !== 0).length;
  const paragraph = said.piece(at).label;
  const where = `sentence ${nth}, paragraph ${paragraph}`;
  console.log(`frost at bytes ${p.start} to ${p.end}: ${where}`);
}
// a sentence's text, its line end read as one space: the sentence of byte 60
const sixty = text(said.piece(said.at(60))).replace("\n", " ");
console.log(`the sentence of byte 60: ${sixty}`);

// the same pieces in scalar values and in UTF-16 units, by an index of the page: the
// seedling takes 4 bytes, 1 scalar value and 2 UTF-16 units, and the é of café 2 bytes
const index = new UnitIndex(page, 16);
const scalar = found.convert(page, index, "scalar");
const utf16 = found.convert(page, index, "utf16");
const last = frosts[frosts.length - 1];
const ends = (tokens) => `${tokens.piece(last).start} to ${tokens.piece(last).end}`;
console.log(`the last frost: bytes ${ends(found)}, scalar values ${ends(scalar)}`);
console.log(`  UTF-16 units ${ends(utf16)}`);
// each frost marked, the page cut at offsets in the language's own unit: bytes in Rust,
// scalar values in Python and UTF-16 units in JavaScript
const own = utf16.pieces().map((p) => page.slice(p.start, p.end));
const marked = own.map((piece, i) => (frosts.includes(i) ? `[${piece}]` : piece)).join("");
console.log(`marked:\n${marked}`);

// the words' bytes: a line, the unit, the length and the count, then 12 bytes a piece
const bytes = found.bytes();
console.log(`${bytes.length} bytes, digest ${found.digest().slice(0, 16)}`);
console.log(`  read back the same: ${Tokens.read(bytes).digest() === found.digest()}`);
// the checker calls the splitter, never words, and holds each token to its word
const relabel = (p) => new Span(p.start, p.end, p.label === 2 ? 1 : p.label);
const forged = new Tokens("byte", found.length, found.pieces().map(relabel));
const held = checkWords(splitter, page, found);
const relabelled = checkWords(splitter, page, forged);
console.log(`checked: ${held}; the number 3 labelled a word: ${relabelled}`);
for (const value of [splitter, found, said, index, scalar, utf16, forged]) value.free();

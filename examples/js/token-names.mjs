import { ground } from "@fastwsp/fastwsp";
const { Span } = ground.span;
const { NameRules, Tokens, checkName, name, nameWords } = ground.token;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};

// how a name is cut: the characters that part its words, and the rules, in rank order, of
// the classes a word begins between: l lower-case, U upper-case, a any letter, 9 a digit
const rules = NameRules.read("names\nseparators _ - .\ncuts l|U U|Ul a|9 9|a");
const cuts = Array.from({ length: rules.cuts }, (_, k) => rules.cut(k)).join(" ");
console.log(`separators ${rules.separators().join(" ")}; cuts in rank order ${cuts}`);

// one name written five ways, each cut and its words lower-cased: one list of words
const ways = ["loadCsvFile", "LoadCSVFile", "load_csv_file", "LOAD-CSV-FILE", "load.csv.file"];
console.log("one name written five ways:");
for (const written of ways) {
  console.log(`  ${written}: ${nameWords(written, name(rules, written)).join(" ")}`);
}

// each word of a name with what began it, the start of a run or the first rule that holds;
// the name is ASCII, so its bytes and its characters count alike
const header = "parseHTTP2Header";
const found = name(rules, header);
const began = (p) => (p.label === 1 ? "at the start" : `by ${rules.cut(p.label - 2)}`);
const words = found.tokens().map((p) => `${header.slice(p.start, p.end)} ${began(p)}`);
console.log(`${header}: ${words.join(", ")}`);
// another table, without the rules for digits, cuts it otherwise
const plain = NameRules.read("names\nseparators _\ncuts l|U U|Ul");
console.log(`  without the digit rules: ${nameWords(header, name(plain, header)).join(" ")}`);

// a table's text may have extra spaces and a final line feed, and is written in one form,
// so a table has one digest
const loose = NameRules.read("names\nseparators   _ -  .\ncuts  l|U U|Ul a|9  9|a\n");
const same = loose.text() === rules.text();
const digest = loose.digest().slice(0, 16);
console.log(`the table written loosely: the same text ${same}, digest ${digest}`);

// the checker reads each rule by a matcher of its own: the cut after parse moved a byte on
const first = found.piece(0).end;
const on = (x) => (x === first ? x + 1 : x);
const moved = found.pieces().map((p) => new Span(on(p.start), on(p.end), p.label));
const forged = new Tokens("byte", found.length, moved);
const held = checkName(rules, header, found);
console.log(`checked: ${held}; the first cut a byte on: ${checkName(rules, header, forged)}`);
// the pieces of one name do not fit another
console.log("the pieces of parseHTTP2Header given for parseHTTP:");
console.log(`  ${refusal(() => nameWords("parseHTTP", found))}`);
for (const value of [rules, found, plain, loose, forged]) value.free();

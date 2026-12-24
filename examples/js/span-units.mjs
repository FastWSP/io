import { ground } from "@fastwsp/fastwsp";
const { UnitIndex, checkIndex } = ground.span;

// what a refusal says, or that the thing was accepted
const refusal = (run) => {
  try {
    run();
    return "accepted";
  } catch (e) {
    return `${e.name}: ${e.message}`;
  }
};
// each boundary of a text in a unit, found from its count of scalar values, the end included
const row = (index, text, unit) => {
  let offsets = "";
  for (let s = 0; s <= index.length("scalar"); s++) {
    const offset = index.convert(text, s, "scalar", unit);
    offsets += String(offset).padStart(3);
  }
  return offsets;
};

// a café's sign with a character of each width in UTF-8: "C" is 1 byte, "é" 2, "€" 3,
// and the cake, from beyond U+FFFF, 4; the index keeps a mark every 4 bytes
const line = "Café 🍰 4€";
const index = new UnitIndex(line, 4);
const units = [["byte", "bytes"], ["scalar", "scalar values"], ["utf16", "UTF-16 units"]];
const lengths = units.map(([unit, words]) => `${index.length(unit)} ${words}`).join(", ");
console.log(`${line}: ${lengths}`);

// a boundary is a place between two characters, the same place in all three units:
// bytes as Rust and a file count them, scalar values as Python, UTF-16 units as JavaScript
for (const [unit, words] of units) {
  const offsets = row(index, line, unit);
  console.log(`  ${words.padEnd(13)}${offsets}`);
}

// the price begins at byte 11: in the other two units, and from UTF-16 units back to bytes
const price = 11;
const atScalar = index.convert(line, price, "byte", "scalar");
const atUnit = index.convert(line, price, "byte", "utf16");
const atByte = index.convert(line, atUnit, "utf16", "byte");
const both = `scalar value ${atScalar} and UTF-16 unit ${atUnit}`;
console.log(`the price begins at byte ${price}, ${both}; unit ${atUnit} is byte ${atByte}`);

// byte 8 falls inside the cake: refused, the reason giving the two boundaries beside it
const cut = refusal(() => index.convert(line, 8, "byte", "scalar"));
console.log(`byte 8: ${cut}`);
// neighbours gives the same two; UTF-16 offset 6 falls between the cake's two units
const [before, after] = index.neighbours(line, 8, "byte");
const [low, high] = index.neighbours(line, 6, "utf16");
console.log(`beside byte 8: ${before} and ${after}; beside UTF-16 unit 6: ${low} and ${high}`);

// the stride changes the index and never an answer: at a stride of 1, a mark for each byte
const fine = new UnitIndex(line, 1);
const marks = `${index.marks} marks at a stride of ${index.stride}`;
console.log(`${marks}, ${fine.marks} at a stride of ${fine.stride}`);
const alike = units.every(([unit]) => row(fine, line, unit) === row(index, line, unit));
const cutAlike = refusal(() => fine.convert(line, 8, "byte", "scalar")) === cut;
console.log(`both give the same boundaries: ${alike}, the same refusal: ${cutAlike}`);

// the index holds no copy of the text: checkIndex says whether it is the index of a text
const own = checkIndex(line, index);
// "€" before the "4": 15 bytes again, and other boundaries
const other = "Café 🍰 €4";
const others = checkIndex(other, index);
console.log(`the index is the index of ${line}: ${own}, and of ${other}: ${others}`);

// an index has one byte form, 53 bytes and 24 a mark, named by its SHA-256
const data = index.bytes();
const size = `53 + 24 x ${index.marks} = ${data.length} bytes`;
const digest = index.digest();
const back = UnitIndex.read(data);
const same = back.digest() === digest;
console.log(`${size}, digest ${digest.slice(0, 16)}, read back the same: ${same}`);
for (const value of [index, fine, back]) value.free();

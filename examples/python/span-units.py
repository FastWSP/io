from fastwsp import Refused
from fastwsp.ground.span import UnitIndex, check_index


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# each boundary of a text in a unit, found from its count of scalar values, the end included
def row(index, text, unit):
    offsets = ""
    for s in range(index.length("scalar") + 1):
        offset = index.convert(text, s, "scalar", unit)
        offsets += str(offset).rjust(3)
    return offsets


# a café's sign with a character of each width in UTF-8: "C" is 1 byte, "é" 2, "€" 3,
# and the cake, from beyond U+FFFF, 4; the index keeps a mark every 4 bytes
line = "Café 🍰 4€"
index = UnitIndex(line, 4)
units = [("byte", "bytes"), ("scalar", "scalar values"), ("utf16", "UTF-16 units")]
lengths = ", ".join(f"{index.length(unit)} {words}" for unit, words in units)
print(f"{line}: {lengths}")

# a boundary is a place between two characters, the same place in all three units:
# bytes as Rust and a file count them, scalar values as Python, UTF-16 units as JavaScript
for unit, words in units:
    offsets = row(index, line, unit)
    print(f"  {words.ljust(13)}{offsets}")

# the price begins at byte 11: in the other two units, and from UTF-16 units back to bytes
price = 11
at_scalar = index.convert(line, price, "byte", "scalar")
at_unit = index.convert(line, price, "byte", "utf16")
at_byte = index.convert(line, at_unit, "utf16", "byte")
both = f"scalar value {at_scalar} and UTF-16 unit {at_unit}"
print(f"the price begins at byte {price}, {both}; unit {at_unit} is byte {at_byte}")

# byte 8 falls inside the cake: refused, the reason giving the two boundaries beside it
cut = refusal(lambda: index.convert(line, 8, "byte", "scalar"))
print(f"byte 8: {cut}")
# neighbours gives the same two; UTF-16 offset 6 falls between the cake's two units
before, after = index.neighbours(line, 8, "byte")
low, high = index.neighbours(line, 6, "utf16")
print(f"beside byte 8: {before} and {after}; beside UTF-16 unit 6: {low} and {high}")

# the stride changes the index and never an answer: at a stride of 1, a mark for each byte
fine = UnitIndex(line, 1)
marks = f"{index.marks} marks at a stride of {index.stride}"
print(f"{marks}, {fine.marks} at a stride of {fine.stride}")
alike = str(all(row(fine, line, unit) == row(index, line, unit) for unit, _ in units)).lower()
cut_alike = str(refusal(lambda: fine.convert(line, 8, "byte", "scalar")) == cut).lower()
print(f"both give the same boundaries: {alike}, the same refusal: {cut_alike}")

# the index holds no copy of the text: check_index says whether it is the index of a text
own = str(check_index(line, index)).lower()
# "€" before the "4": 15 bytes again, and other boundaries
other = "Café 🍰 €4"
others = str(check_index(other, index)).lower()
print(f"the index is the index of {line}: {own}, and of {other}: {others}")

# an index has one byte form, 53 bytes and 24 a mark, named by its SHA-256
data = index.bytes()
size = f"53 + 24 x {index.marks} = {len(data)} bytes"
digest = index.digest()
back = UnitIndex.read(data)
same = str(back.digest() == digest).lower()
print(f"{size}, digest {digest[:16]}, read back the same: {same}")

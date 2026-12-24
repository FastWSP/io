from fastwsp import Refused
from fastwsp.ground.span import UnitIndex

text = "aé€😀z"  # characters of 1, 2, 3, 4 and 1 bytes
index = UnitIndex(text, 4)
lengths = [index.length(unit) for unit in ("byte", "scalar", "utf16")]
assert lengths == [11, 5, 6]
assert index.convert(text, 10, "byte", "utf16") == 5
assert index.convert(text, 3, "utf16", "byte") == 6
# Byte 8 is inside the fourth character: refused, and the boundaries beside it are given.
try:
    index.convert(text, 8, "byte", "scalar")
    raise AssertionError("byte 8, inside a character, was converted")
except Refused:
    pass
assert index.neighbours(text, 8, "byte") == (6, 10)
assert UnitIndex.read(index.bytes()) == index

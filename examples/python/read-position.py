from fastwsp.make.data import from_rule
from fastwsp.law.sym import symmetric_copy
from fastwsp.know.read import by_position, by_structure

t = from_rule("D5")
reading = by_position(t.reference)
print(reading)
copy = symmetric_copy(t.reference, 20261204)
print("symmetric copy, by position:", by_position(copy) or "no reading")
same = by_structure(copy) == reading
print("symmetric copy, by structure:", "the same reading" if same else "another")

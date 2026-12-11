from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant
from fastwsp.law.sym import symmetric_copy
from fastwsp.know.read import by_structure

t = from_rule("D5")
reading = by_structure(t.reference)
print(reading)
copy = symmetric_copy(t.reference, 20261204)
same = by_structure(copy) == reading
print("symmetric copy:", "the same reading" if same else "another reading")
print("outputs 1 and 2 swapped:")
print(by_structure(plant(t.reference, "swapped_outputs", rows=(1, 2))))
print("hot unit 3:", by_structure(plant(t.reference, "hot_unit", unit=3)) or "no reading")

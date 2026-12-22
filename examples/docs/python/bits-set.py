from fastwsp import Refused
from fastwsp.ground.bits import Bits

# Ten candidates; those with one value of an attribute, and those still in play.
red = Bits(10, [0, 2, 3, 7])
left = Bits(10, [2, 3, 4, 5, 7, 9])
assert left.intersection_count(red) == 3  # 2, 3 and 7, counted without building the set
assert left.intersection(red).members == [2, 3, 7]
assert left.difference(red).count == 3  # 4, 5 and 9
assert left.union(red).count == 7
# A step that narrows the candidates in place, allocating nothing.
alive = left.copy()
alive.intersect_with(red)
assert alive == left.intersection(red)
try:
    Bits(10, [10])  # 10 is not below 10
    raise AssertionError("10 was taken as a member below 10")
except Refused:
    pass

from fractions import Fraction

from fastwsp.ground.fact import Store, merge, verify_merge
from fastwsp.ground.scan import Names

names = Names([b"he", b"hers", b"his", b"she"], 100)
a, b = Store(names, [1], 10), Store(names, [], 10)
a.insert((0, 1, "name", 2, False, 3, 1))
b.insert((0, 1, "name", 2, True, 2, Fraction(3, 4)))
assert verify_merge(a, b, merge(a, b)) == []
assert verify_merge(a, b, a) == ["statement 0 of store 2 is not in the merged store"]

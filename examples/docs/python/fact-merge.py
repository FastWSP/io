from fractions import Fraction

from fastwsp.ground.fact import Store, merge
from fastwsp.ground.scan import Names

names = Names([b"he", b"hers", b"his", b"she"], 100)
a, b = Store(names, [1], 10), Store(names, [], 10)
a.insert((0, 1, "name", 2, False, 3, 1))
b.insert((0, 1, "name", 2, True, 2, Fraction(3, 4)))
both = merge(a, b)
assert both.digest() == merge(b, a).digest()
assert (len(both), both.single()) == (2, [1])
assert (a.count("denied"), both.count("denied")) == (0, 1)
assert merge(a, a) == a

from fractions import Fraction

from fastwsp.ground.fact import Store
from fastwsp.ground.scan import Names

names = Names([b"he", b"hers", b"his", b"she"], 100)
store = Store(names, [1], 10)
store.insert((0, 1, "name", 2, False, 3, 1))
store.insert((0, 1, "name", 3, False, 3, Fraction(1, 2)))
store.insert((0, 1, "name", 2, True, 2, Fraction(3, 4)))
store.insert((0, 1, "name", 2, False, 2, 1))
assert store.count("agrees") == 1
assert store.count("denied") == 2
assert store.count("two_values") == 2

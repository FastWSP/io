from fractions import Fraction

from fastwsp.ground.fact import Store
from fastwsp.ground.scan import Names

names = Names([b"he", b"hers", b"his", b"she"], 100)
said = (0, 1, "name", 2, False, 3, 1)
other = (0, 1, "name", 3, False, 3, Fraction(1, 2))
one, two = Store(names, [1], 10), Store(names, [1], 99)
one.insert(said)
one.insert(other)
two.insert(other)
two.insert(said)
assert one == two
assert one.digest() == two.digest()

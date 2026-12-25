from fractions import Fraction

from fastwsp import Refused
from fastwsp.ground.fact import Store
from fastwsp.ground.scan import Names

names = Names([b"he", b"hers", b"his", b"she"], 100)
store = Store(names, [], 10)
said = (0, 1, "name", 2, False, 3, 1)
denied = (0, 1, "name", 2, True, 2, Fraction(3, 4))
store.insert(denied)
store.insert(said)
page = store.findings("denied", 0, 10)
assert page == [("denied", said, denied)]
assert store.findings("denied", 1, 10) == []
try:
    store.findings("denied", 0, 65536 + 1)
    raise AssertionError("a page above 65,536 findings was given")
except Refused:
    pass

from fractions import Fraction

from fastwsp import Refused
from fastwsp.ground.fact import Store, verify
from fastwsp.ground.scan import Names

names = Names([b"he", b"hers", b"his", b"she"], 100)
store = Store(names, [], 10)
store.insert((0, 1, "name", 2, False, 3, 1))
store.insert((0, 1, "name", 2, True, 2, Fraction(3, 4)))
found = store.findings("denied", 0, 10)
assert verify(store, "denied", found, 1) == []
try:
    verify(store, "denied", found, 0)
    raise AssertionError("a recount past its budget was made")
except Refused:
    pass
assert verify(store, "denied", [], 1) == [
    "the store holds 1 findings of this kind, and 0 were given"
]

from fastwsp import Refused
from fastwsp.ground.wide import WideInteger, WideRational, check_fraction


def w(n):
    return WideInteger(n, 64)


claimed = WideRational.parse("-3/2", 64)
assert check_fraction(w(6), w(-4), claimed)
assert not check_fraction(w(6), w(4), claimed)
try:
    check_fraction(w(6), w(0), claimed)
    raise AssertionError("a denominator of 0 was checked")
except Refused:
    pass

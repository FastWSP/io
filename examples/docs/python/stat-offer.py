from fractions import Fraction
from fastwsp import Refused
from fastwsp.measure.stat import offer

# 1 − (1 − 1/2)³
assert offer(Fraction(1, 2), 3) == Fraction(7, 8)
try:
    offer(Fraction(1, 2), 0)  # no candidates: refused
    raise AssertionError("an offer of nothing was made")
except Refused:
    pass

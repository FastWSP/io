from fractions import Fraction
from fastwsp import Refused
from fastwsp.measure.stat import se

# √(1/2 · 1/2 / 100) = 0.05
assert abs(se(Fraction(1, 2), 100) - 0.05) < 1e-12
try:
    se(Fraction(1, 2), 0)
    raise AssertionError("an error of nothing was given")
except Refused:
    pass

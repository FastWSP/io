from fractions import Fraction
from fastwsp.law.count import rounding_shift

x = [1, -2, 3]
assert rounding_shift(x, 3) == Fraction(7, 2000)

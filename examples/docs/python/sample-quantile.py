from fractions import Fraction

from fastwsp import Refused
from fastwsp.measure.sample import quantile

sample = [1, 2, 4, 8, 16]
q = quantile(sample, Fraction(3, 4), 8)
assert (q.lower_index, q.upper_index) == (4, 5)
assert q.weight == Fraction(1, 3)
assert q.value == Fraction(32, 3)
assert quantile(sample, Fraction(3, 4), 1).value == 8
try:
    quantile(sample, Fraction(3, 4), 0)
    raise AssertionError("a rule of 0 was taken")
except Refused:
    pass

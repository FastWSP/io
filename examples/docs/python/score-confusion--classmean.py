from fractions import Fraction

from fastwsp.measure.score import confusion

# Class 2 is never given, so its precision is none.
m = confusion([0, 0, 1, 2], [0, 1, 1, 1], 3).mean_precision()
assert (m.defined, m.classes) == (2, 3)
assert m.sum == Fraction(4, 3)
assert m.over_defined == Fraction(2, 3)
assert m.over_all == Fraction(4, 9)

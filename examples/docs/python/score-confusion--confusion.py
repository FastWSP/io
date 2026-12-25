from fractions import Fraction

from fastwsp.measure.score import confusion

t = confusion([0, 0, 0, 1, 1, 1, 2, 2], [0, 0, 1, 1, 1, 1, 0, 1], 3)
assert t.class_(1).f1 == Fraction(3, 4)
assert t.class_(2).precision is None
assert t.mean_f1().over_all == Fraction(17, 36)

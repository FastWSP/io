from fractions import Fraction

from fastwsp.measure.sample import proportion_at_least

alpha = Fraction(1, 20)
assert proportion_at_least(30, 30, alpha, Fraction(7, 8), 64)
assert not proportion_at_least(30, 30, alpha, Fraction(8, 9), 64)

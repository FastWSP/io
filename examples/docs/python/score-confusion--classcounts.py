from fractions import Fraction

from fastwsp.measure.score import ClassCounts

c = ClassCounts(3, 2, 0)
assert c.precision == Fraction(3, 5)
assert c.recall == Fraction(1, 1)
assert c.f1 == Fraction(3, 4)

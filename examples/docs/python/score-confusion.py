from fractions import Fraction

from fastwsp.measure.score import Confusion

t = Confusion(2)
t.add_all([0, 0, 1], [0, 1, 1])
assert (t.items, t.agreed) == (3, 2)
assert t.class_(1).precision == Fraction(1, 2)
assert t.pooled == Fraction(2, 3)

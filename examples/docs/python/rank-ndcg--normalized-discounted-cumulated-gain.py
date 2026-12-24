from fractions import Fraction
from fastwsp.ground.num import Interval
from fastwsp.measure.rank import normalized_discounted_cumulated_gain

g = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0]
n = normalized_discounted_cumulated_gain(g, [3, 3, 3, 2, 2, 2, 1, 1, 1, 1], 2)
assert (n[0].lo, n[0].hi) == (1.0, 1.0)
# (3 + 2) / (3 + 3), both sums exact at base 2: the tightest interval around 5/6.
assert n[1] == Interval.of(Fraction(5, 6))

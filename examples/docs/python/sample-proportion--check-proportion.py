from fractions import Fraction

from fastwsp.measure.sample import Proportion, check_proportion, proportion

alpha = Fraction(1, 20)
limits = proportion(3, 10, alpha, 8, 64)
assert check_proportion(limits, 64)
step = Fraction(1, 256)
moved = Proportion(3, 10, alpha, 8, limits.lower + step, limits.upper)
assert not check_proportion(moved, 64)

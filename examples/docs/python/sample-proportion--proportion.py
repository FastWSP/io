from fractions import Fraction

from fastwsp.measure.sample import Proportion, proportion

limits = proportion(3, 10, Fraction(1, 20), 8, 64)
assert (limits.lower, limits.upper) == (Fraction(17, 256), Fraction(21, 32))
assert len(limits.bytes()) == 136
assert Proportion.read(limits.bytes()) == limits

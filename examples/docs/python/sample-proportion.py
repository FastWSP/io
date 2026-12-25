from fractions import Fraction

from fastwsp.measure.sample import proportion

alpha = Fraction(1, 20)
limits = proportion(15, 30, alpha, 16, 64)
assert limits.bits == 16
assert limits.lower == Fraction(10255, 32768)
assert limits.upper == Fraction(22513, 32768)
# Six limbs end after level 6: a coarser pair that holds the finer one.
coarse = proportion(15, 30, alpha, 16, 6)
assert coarse.bits == 6
assert (coarse.lower, coarse.upper) == (Fraction(5, 16), Fraction(11, 16))

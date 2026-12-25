from fractions import Fraction

from fastwsp.ground.num import verify_reading

lo, hi = Fraction(9, 20), Fraction(11, 20)
q = Fraction(1, 2)
assert verify_reading("0.5", q, lo, hi, "cannot-tell") == []
assert len(verify_reading("0.5", q, lo, hi, "below")) > 0
assert len(verify_reading("0.50", q, lo, hi, "cannot-tell")) > 0

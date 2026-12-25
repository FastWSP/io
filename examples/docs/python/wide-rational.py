from fastwsp import Overflow
from fastwsp.ground.num import Rational
from fastwsp.ground.wide import WideInteger, WideRational

a = WideRational(WideInteger(6, 64), WideInteger(-4, 64))
assert str(a) == "-3/2"
assert a == WideRational.parse("-1.5", 64)
# (7/8)^48 passes what a Rational holds, and stays exact here.
step = WideRational.parse("7/8", 64)
power = WideRational.parse("1", 64)
for _ in range(48):
    power = power * step
assert power.denominator.bits == 145
try:
    power.to_rational()
    raise AssertionError("a Rational held (7/8)^48")
except Overflow:
    pass
assert a.to_rational() == Rational(-3, 2)

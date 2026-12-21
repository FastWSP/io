from fastwsp import Refused
from fastwsp.ground.num import Rational

a = Rational(6, -4)
assert (a.numerator, a.denominator) == (-3, 2)
assert a == Rational.parse("-3/2")
tenth = Rational(1, 10)
assert tenth + tenth + tenth == Rational(3, 10)
try:
    Rational(1, 0)
    raise AssertionError("a zero denominator was taken")
except Refused:
    pass

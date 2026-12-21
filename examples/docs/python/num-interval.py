from fastwsp import Refused
from fastwsp.ground.num import Interval, Rational

third = Rational(1, 3)
assert Interval.of(third).contains(third)
near = Interval.around(third, Rational(1, 100))
assert near.contains(Rational(33, 100))
assert not near.contains(Rational(1, 2))
try:
    Interval(1.0, 0.0)
    raise AssertionError("an interval upside down was made")
except Refused:
    pass

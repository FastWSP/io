from fastwsp.ground.num import Rational
from fastwsp.ground.wide import nearest_f64_of

assert nearest_f64_of(Rational(1, 10)) == 0.1
assert nearest_f64_of(Rational(-(2**127), 1)) == -(2.0**127)

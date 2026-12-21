from fractions import Fraction
from fastwsp import Refused
from fastwsp.ground.net import forward
from fastwsp.make.build import step

# [x + y ≥ 2]
s = step([1, 1], 2)
assert forward(s, [1, 1]) == [1]
assert forward(s, [1, 0]) == [0]
assert s.widths == [2, 2, 1]
# A coefficient that is not whole is refused.
try:
    step([Fraction(1, 2), 1], 2)
    raise AssertionError("a coefficient of 1/2 was taken")
except Refused:
    pass

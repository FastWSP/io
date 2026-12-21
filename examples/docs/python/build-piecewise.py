from fractions import Fraction
from fastwsp.ground.net import forward
from fastwsp.make.build import curve

# A tent: up from (0, 0) to (1, 1), down to (2, 0).
tent = curve([(0, 0), (1, 1), (2, 0)])
assert tent.widths == [1, 2, 1]
assert forward(tent, [Fraction(1, 2)]) == [Fraction(1, 2)]
assert forward(tent, [-5]) == [0]  # y_0 before the first knot
assert forward(tent, [3]) == [-1]  # the last slope after the last

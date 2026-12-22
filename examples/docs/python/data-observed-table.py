from fractions import Fraction
from fastwsp.make.data import from_points

i = lambda n: [n]
classes = ["no", "yes"]
points = [(i(0), 0), (i(0), 1), (i(0), 0), (i(1), 1)]
o = from_points([[0, 1]], classes, points)
assert o.ceiling == Fraction(3, 4)
assert o.conflicts == [i(0)]

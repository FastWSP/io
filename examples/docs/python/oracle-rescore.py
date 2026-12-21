from fractions import Fraction
from fastwsp.ground.text import parse
from fastwsp.measure.oracle import rescore_exact

# Two outputs, x and −x: the decision is 0 for x > 0 and 1 for x < 0.
net = parse("arch 1-2 linear\nL1.W[:, :] = [1, -1]\nL1.b[:] = [0, 0]")
points = [([1], 0), ([2], 0), ([-1], 1), ([-3], 0)]
assert rescore_exact(net, points) == Fraction(3, 4)

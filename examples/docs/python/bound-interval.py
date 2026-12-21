from fastwsp.know.bound import interval
from fastwsp.make.build import xor

# xor = relu(a + b) − 2 relu(a + b − 1) on [0, 1]²: the units lie in [0, 2] and [0, 1].
bounds = interval(xor(), [(0, 1), (0, 1)])
assert bounds == [(-2, 2)]
